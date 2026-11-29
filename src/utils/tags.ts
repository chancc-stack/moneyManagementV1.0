export function normalizeTag(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^#+/, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .toLowerCase();

  return cleaned.length > 0 ? `#${cleaned}` : null;
}

export function parseTagsInput(rawInput: string): string[] {
  const parts = rawInput
    .split(/[\s,]+/)
    .map(normalizeTag)
    .filter((tag): tag is string => tag !== null);

  return Array.from(new Set(parts));
}

export function mergeTags(
  existing: string[] | undefined,
  rawInput: string
): string[] {
  const normalizedExisting = (existing || [])
    .map(normalizeTag)
    .filter((tag): tag is string => tag !== null);
  const incoming = parseTagsInput(rawInput);
  return Array.from(new Set([...normalizedExisting, ...incoming]));
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#[a-zA-Z0-9_-]+/g);
  if (!matches) return [];
  const normalized = matches
    .map(normalizeTag)
    .filter((tag): tag is string => tag !== null);
  return Array.from(new Set(normalized));
}
