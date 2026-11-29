import { useState } from "react";
import { Sparkles, ArrowRight, AlertCircle, RefreshCw, Check, X, Calendar, Edit2, Globe, ExternalLink } from "lucide-react";
import { Transaction, TransactionCategory, TransactionType } from "../types";
import { categoryConfig } from "./TransactionList";
import TagInput from "./TagInput";
import { extractHashtags } from "../utils/tags";

interface GroundingSource {
  title: string;
  uri: string;
}

interface AiInputBarProps {
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
  availableTags?: string[];
}

export default function AiInputBar({
  onAddTransaction,
  availableTags = [],
}: AiInputBarProps) {
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Parsed result preview state (before adding to ledger)
  const [previewTx, setPreviewTx] = useState<Omit<Transaction, "id"> | null>(null);
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>([]);
  const [isEditingPreview, setIsEditingPreview] = useState(false);

  // Fun example prompts
  const examples = [
    { text: "🍔 Spent 14.50 on a burger combo for lunch today", display: "Burger lunch" },
    { text: "🚌 2.75 for train ride yesterday", display: "Train ticket" },
    { text: "💡 paid 85 for water bill last night", display: "Water bill" },
    { text: "💰 received 1200 as weekly consultant payment", display: "Salary/Income" },
  ];

  const handleParse = async (textToParse: string) => {
    if (!textToParse.trim()) return;
    setLoading(true);
    setError(null);
    setPreviewTx(null);
    setGroundingSources([]);

    const todayStr = new Date().toISOString().split("T")[0];

    try {
      const response = await fetch("/api/parse-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToParse,
          currentDate: todayStr,
        }),
      });

      const rawBody = await response.text();
      let data: any = null;
      try {
        data = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        throw new Error(
          response.ok
            ? "Received an unexpected response format from the server."
            : `Server error (${response.status}). Please try again.`
        );
      }

      if (!response.ok || !data?.success || !data?.transaction) {
        throw new Error(data?.error || "Failed to process text with AI.");
      }

      const extractedTags = Array.from(
        new Set([
          ...extractHashtags(textToParse),
          ...extractHashtags(data.transaction?.note || ""),
          ...(Array.isArray(data.transaction?.tags) ? data.transaction.tags : []),
        ])
      );

      setPreviewTx({
        ...data.transaction,
        amount: Number(data.transaction.amount) || 0,
        tags: extractedTags.length > 0 ? extractedTags : undefined,
      });
      setGroundingSources(Array.isArray(data.sources) ? data.sources : []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (previewTx) {
      onAddTransaction(previewTx);
      setPreviewTx(null);
      setGroundingSources([]);
      setInputText("");
      setIsEditingPreview(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col gap-4 transition-colors duration-200">
      <div className="flex items-center gap-2">
        <div className="p-2 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 rounded-xl">
          <Sparkles size={18} className="animate-pulse" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">AI Auto Bookkeeper</h3>
          <p className="text-[11px] text-slate-400">Type what you spent or earned, and AI will categorize it</p>
        </div>
      </div>

      {/* Main input wrapper */}
      <div className="relative">
        <textarea
          rows={2}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="I spent $15.80 on delicious beef noodles for dinner tonight..."
          className="w-full bg-slate-50 dark:bg-slate-900/70 border border-slate-100/80 dark:border-slate-800 rounded-2xl p-4 pr-12 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-400 focus:bg-white dark:focus:bg-slate-900 transition-all resize-none"
          disabled={loading}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleParse(inputText);
            }
          }}
        />
        <button
          onClick={() => handleParse(inputText)}
          disabled={loading || !inputText.trim()}
          className="absolute right-3 bottom-4 p-2 bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-100 dark:disabled:bg-slate-800 text-white disabled:text-slate-400 dark:disabled:text-slate-600 rounded-xl shadow-sm transition-all duration-200 cursor-pointer"
          title="Submit to AI"
        >
          {loading ? (
            <RefreshCw size={16} className="animate-spin" />
          ) : (
            <ArrowRight size={16} />
          )}
        </button>
      </div>

      {/* Examples section */}
      {!previewTx && !loading && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Try Examples</span>
          <div className="flex flex-wrap gap-1.5">
            {examples.map((ex, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setInputText(ex.text);
                  handleParse(ex.text);
                }}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900/60 hover:bg-indigo-50/50 dark:hover:bg-indigo-500/15 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 font-medium rounded-xl transition-all cursor-pointer"
              >
                {ex.display}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="flex items-start gap-2.5 p-3 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 rounded-2xl border border-rose-100/60 dark:border-rose-400/20 text-xs">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Parsing Error</span>
            <span className="text-rose-500/90 dark:text-rose-300/90">{error}</span>
          </div>
        </div>
      )}

      {/* Loading state visual indicator */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-6 bg-slate-50/50 dark:bg-slate-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
          <RefreshCw size={24} className="text-indigo-500 dark:text-indigo-400 animate-spin mb-2" />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-300">AI is analyzing your sentence...</span>
          <span className="text-[10px] text-slate-400 mt-0.5">Extracting category, amount, notes, and dates</span>
        </div>
      )}

      {/* AI Preview and edit panel (Draft) */}
      {previewTx && (
        <div className="p-5 bg-indigo-50/40 dark:bg-indigo-500/10 rounded-2xl border border-indigo-100/60 dark:border-indigo-400/20 flex flex-col gap-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-300 text-xs font-semibold">
              <Sparkles size={14} />
              <span>AI Extracted Entry Preview</span>
            </div>
            <button
              onClick={() => setIsEditingPreview(!isEditingPreview)}
              className="text-[11px] text-indigo-600 dark:text-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-200 font-semibold flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-indigo-100 dark:border-slate-700 shadow-2xs cursor-pointer"
            >
              <Edit2 size={10} />
              <span>{isEditingPreview ? "Done Tweaking" : "Tweak Values"}</span>
            </button>
          </div>

          {isEditingPreview ? (
            /* Editing Layout */
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Notes</label>
                <input
                  type="text"
                  value={previewTx.note}
                  onChange={(e) => setPreviewTx({ ...previewTx, note: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-400 text-slate-700 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={previewTx.amount}
                  onChange={(e) => setPreviewTx({ ...previewTx, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-400 text-slate-700 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Category</label>
                <select
                  value={previewTx.category}
                  onChange={(e) => setPreviewTx({ ...previewTx, category: e.target.value as TransactionCategory })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-400 text-slate-700 dark:text-slate-200"
                >
                  {Object.keys(categoryConfig).map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Type</label>
                <select
                  value={previewTx.type}
                  onChange={(e) => setPreviewTx({ ...previewTx, type: e.target.value as TransactionType })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-400 text-slate-700 dark:text-slate-200"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Date</label>
                <input
                  type="date"
                  value={previewTx.date}
                  onChange={(e) => setPreviewTx({ ...previewTx, date: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-400 text-slate-700 dark:text-slate-200"
                />
              </div>
            </div>
          ) : (
            /* Static Readable Layout */
            <div className="flex items-center justify-between p-3.5 bg-white dark:bg-slate-900/70 rounded-2xl border border-indigo-100/50 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl border ${categoryConfig[previewTx.category]?.bg || "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300"}`}>
                  {(() => {
                    const Icon = categoryConfig[previewTx.category]?.icon || categoryConfig.Other.icon;
                    return <Icon size={16} />;
                  })()}
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-100 block">{previewTx.note || previewTx.category}</span>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                    <span className="font-semibold">{previewTx.category}</span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <Calendar size={10} />
                      {previewTx.date}
                    </span>
                  </div>
                </div>
              </div>

              <span className={`text-base font-bold font-display tabular-nums ${previewTx.type === "expense" ? "text-rose-500 dark:text-rose-400" : "text-emerald-500 dark:text-emerald-400"}`}>
                {previewTx.type === "expense" ? "-" : "+"}${previewTx.amount.toFixed(2)}
              </span>
            </div>
          )}

          {/* Custom tags for AI preview entry */}
          <TagInput
            tags={previewTx.tags || []}
            onChange={(tags) =>
              setPreviewTx({
                ...previewTx,
                tags: tags.length > 0 ? tags : undefined,
              })
            }
            suggestions={availableTags}
            compact
          />

          {/* Google Search Grounding Sources */}
          {groundingSources.length > 0 && (
            <div className="p-2.5 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-indigo-100/70 dark:border-slate-800 flex flex-col gap-1.5">
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Globe size={11} className="text-indigo-500 dark:text-indigo-300" />
                <span>Verified with Google Search</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {groundingSources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 border border-slate-200/70 dark:border-slate-700 text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors max-w-full"
                  >
                    <span className="truncate max-w-[180px]">{src.title}</span>
                    <ExternalLink size={10} className="shrink-0 opacity-70" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 text-xs">
            <button
              onClick={() => {
                setPreviewTx(null);
                setGroundingSources([]);
              }}
              className="flex-1 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 dark:text-slate-300 font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X size={14} />
              <span>Discard</span>
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check size={14} />
              <span>Confirm & Save</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
