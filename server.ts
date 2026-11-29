import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

const VALID_CATEGORIES = [
  "Food",
  "Transport",
  "Utilities",
  "Entertainment",
  "Shopping",
  "Salary",
  "Other",
] as const;

type ValidCategory = (typeof VALID_CATEGORIES)[number];

interface GroundingSource {
  title: string;
  uri: string;
}

// Lazy-initialized Gemini Client helper
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error(
        "GEMINI_API_KEY is not configured. Please check your key in the Settings > Secrets panel."
      ),
      { status: 500 }
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(error: any): boolean {
  const status = error?.status ?? error?.code;
  const message = String(error?.message || "").toLowerCase();
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return (
    message.includes("resource_exhausted") ||
    message.includes("temporarily unavailable") ||
    message.includes("econnreset") ||
    message.includes("etimedout") ||
    message.includes("fetch failed")
  );
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries && isRetryableError(error)) {
        await sleep(400 * Math.pow(2, attempt));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

function extractJsonObject(rawText: string): Record<string, any> {
  const stripped = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const direct = JSON.parse(stripped);
    if (direct && typeof direct === "object" && !Array.isArray(direct)) {
      return direct;
    }
  } catch {
    // Fall back to balanced brace extraction
  }

  let depth = 0;
  let startIndex = -1;
  let inString = false;
  let escapeNext = false;

  for (let i = 0; i < rawText.length; i++) {
    const ch = rawText[i];
    if (escapeNext) {
      escapeNext = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escapeNext = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") {
      if (depth === 0) startIndex = i;
      depth += 1;
    } else if (ch === "}" && depth > 0) {
      depth -= 1;
      if (depth === 0 && startIndex !== -1) {
        const candidate = rawText.slice(startIndex, i + 1);
        try {
          const parsed = JSON.parse(candidate);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            return parsed;
          }
        } catch {
          startIndex = -1;
        }
      }
    }
  }

  throw new Error("Could not extract structured transaction data from AI response.");
}

function parseAmount(rawAmount: unknown): number | null {
  if (typeof rawAmount === "number" && Number.isFinite(rawAmount)) {
    const rounded = Math.round(Math.abs(rawAmount) * 100) / 100;
    return rounded > 0 ? rounded : null;
  }
  if (typeof rawAmount === "string") {
    const cleaned = rawAmount.replace(/[^0-9.-]/g, "");
    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed)) {
      const rounded = Math.round(Math.abs(parsed) * 100) / 100;
      return rounded > 0 ? rounded : null;
    }
  }
  return null;
}

function normalizeCategory(
  rawCategory: unknown,
  note: string,
  originalText: string
): ValidCategory {
  if (typeof rawCategory === "string") {
    const exact = VALID_CATEGORIES.find(
      (cat) => cat.toLowerCase() === rawCategory.trim().toLowerCase()
    );
    if (exact) return exact;
  }

  const combined = `${String(rawCategory || "")} ${note} ${originalText}`.toLowerCase();

  if (
    /\b(salary|paycheck|wage|payroll|bonus|freelance|consulting|dividend|stipend|income|earned|received)\b/.test(
      combined
    )
  ) {
    return "Salary";
  }
  if (
    /\b(food|grocer|lunch|dinner|breakfast|brunch|coffee|cafe|starbucks|restaurant|burger|pizza|ramen|noodle|snack|drink|meal|bakery|ubereats|doordash)\b/.test(
      combined
    )
  ) {
    return "Food";
  }
  if (
    /\b(transport|uber|lyft|taxi|cab|bus|train|metro|subway|flight|airline|gas|fuel|petrol|parking|toll|commute|transit)\b/.test(
      combined
    )
  ) {
    return "Transport";
  }
  if (
    /\b(utilit|rent|mortgage|water|electric|power|internet|wifi|phone|mobile|bill|insurance)\b/.test(
      combined
    )
  ) {
    return "Utilities";
  }
  if (
    /\b(entertain|netflix|spotify|hulu|disney|movie|cinema|concert|game|gaming|steam|music|youtube|ticket)\b/.test(
      combined
    )
  ) {
    return "Entertainment";
  }
  if (
    /\b(shop|amazon|target|walmart|ikea|cloth|apparel|shoe|gift|electronics|store|mall|retail|iphone|laptop)\b/.test(
      combined
    )
  ) {
    return "Shopping";
  }

  return "Other";
}

function normalizeDate(rawDate: unknown, fallbackDate: string): string {
  if (typeof rawDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())) {
    const parsed = new Date(`${rawDate.trim()}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) {
      return rawDate.trim();
    }
  }
  return fallbackDate;
}

function normalizeTags(rawTags: unknown): string[] | undefined {
  if (!Array.isArray(rawTags)) return undefined;
  const cleaned = rawTags
    .map((tag) =>
      String(tag || "")
        .trim()
        .replace(/^#+/, "")
        .replace(/\s+/g, "-")
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .toLowerCase()
    )
    .filter((t) => t.length > 0)
    .map((t) => `#${t}`);

  const unique = Array.from(new Set(cleaned)).slice(0, 3);
  return unique.length > 0 ? unique : undefined;
}

function extractGroundingSources(response: any): GroundingSource[] {
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (typeof uri === "string" && uri.startsWith("http") && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        uri,
        title: typeof title === "string" && title.trim() ? title.trim() : uri,
      });
    }
  }

  return sources.slice(0, 5);
}

// AI Bookkeeping text parsing endpoint
app.post("/api/parse-transaction", async (req, res) => {
  try {
    const { text, currentDate } = req.body;
    if (!text || typeof text !== "string" || !text.trim()) {
      res.status(400).json({ success: false, error: "Input text is required." });
      return;
    }

    const referenceDate =
      typeof currentDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(currentDate)
        ? currentDate
        : new Date().toISOString().split("T")[0];

    const ai = getGeminiClient();
    const prompt = `
Parse the following bookkeeping entry into a single JSON object.
Reference Date (Today): ${referenceDate}
User Input: "${text.trim()}"

If the entry mentions a non-USD currency (e.g., EUR, GBP, JPY, HKD, CAD), a named product/subscription plan without an explicit price, or an unfamiliar merchant/company, use Google Search to find accurate up-to-date exchange rates, current USD pricing, or merchant category information.

Return ONLY valid JSON with these exact keys:
{
  "amount": <positive number in USD, e.g. 15.80>,
  "type": "expense" | "income",
  "category": "Food" | "Transport" | "Utilities" | "Entertainment" | "Shopping" | "Salary" | "Other",
  "note": "<concise clean description>",
  "date": "YYYY-MM-DD",
  "tags": ["#optional-tag"]
}
    `.trim();

    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction: `
You are an accurate personal accounting assistant.
Always return ONLY a raw JSON object (no markdown fences, no commentary) with keys:
- "amount": positive USD number. Convert foreign currencies to USD or look up current USD pricing via Google Search if no number is stated.
- "type": "expense" or "income".
- "category": strictly one of "Food", "Transport", "Utilities", "Entertainment", "Shopping", "Salary", "Other". Map any specialized expense (e.g., healthcare, gym, pets, travel hotels, education, gifts) to the closest category above (usually "Other", "Transport", or "Shopping") and add a short lowercase hashtag in "tags" (e.g., ["#healthcare"]).
- "note": short, clean description of the transaction.
- "date": resolved YYYY-MM-DD date based on the Reference Date.
- "tags": optional array of 0-3 short lowercase "#tag" strings.
          `.trim(),
        },
      })
    );

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No response content generated from Gemini.");
    }

    const rawParsed = extractJsonObject(resultText);
    const amount = parseAmount(rawParsed.amount);
    if (amount === null) {
      res.status(422).json({
        success: false,
        error:
          "Could not determine a valid dollar amount. Please include an amount or a specific item/subscription name.",
      });
      return;
    }

    const note =
      typeof rawParsed.note === "string" && rawParsed.note.trim()
        ? rawParsed.note.trim()
        : text.trim().slice(0, 80);

    const category = normalizeCategory(rawParsed.category, note, text);
    const type: "expense" | "income" =
      rawParsed.type === "income" ||
      (rawParsed.type !== "expense" && category === "Salary")
        ? "income"
        : "expense";
    const date = normalizeDate(rawParsed.date, referenceDate);
    const tags = normalizeTags(rawParsed.tags);
    const sources = extractGroundingSources(response);

    res.json({
      success: true,
      transaction: {
        amount,
        type,
        category,
        note,
        date,
        ...(tags ? { tags } : {}),
      },
      sources,
    });
  } catch (error: any) {
    console.error("Error in /api/parse-transaction:", error);

    const status = typeof error?.status === "number" ? error.status : 500;
    const rawMsg = String(error?.message || "");
    const lowerMsg = rawMsg.toLowerCase();

    let clientError = rawMsg || "An error occurred while parsing the transaction with AI.";
    let responseStatus = status >= 400 && status < 600 ? status : 500;

    if (
      status === 403 ||
      lowerMsg.includes("permission_denied") ||
      lowerMsg.includes("api_key_invalid") ||
      lowerMsg.includes("api key not valid")
    ) {
      responseStatus = status === 403 ? 403 : 400;
      clientError =
        "Gemini API key is missing, invalid, or lacks permission. Please check your key in the Settings > Secrets panel.";
    } else if (status === 429 || lowerMsg.includes("resource_exhausted")) {
      responseStatus = 429;
      clientError =
        "Gemini API rate limit or quota reached. Please wait a moment or check your billing key in Settings > Secrets.";
    } else if (status === 404 || lowerMsg.includes("not_found")) {
      responseStatus = 404;
      clientError = "The configured Gemini model could not be found. Please try again.";
    }

    res.status(responseStatus).json({
      success: false,
      error: clientError,
    });
  }
});

// Main server startup
async function startServer() {
  // Vite integration middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Bookkeeper Server running on http://localhost:${PORT}`);
  });
}

startServer();
