import { useState, KeyboardEvent } from "react";
import { Hash, Plus, X } from "lucide-react";
import { mergeTags, normalizeTag } from "../utils/tags";

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  compact?: boolean;
}

const DEFAULT_SUGGESTIONS = ["#work", "#vacation", "#essential", "#subscription"];

export default function TagInput({
  tags,
  onChange,
  suggestions = [],
  compact = false,
}: TagInputProps) {
  const [draft, setDraft] = useState("");

  const commitDraft = () => {
    if (!draft.trim()) return;
    const updated = mergeTags(tags, draft);
    onChange(updated);
    setDraft("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitDraft();
    } else if (e.key === "Backspace" && !draft && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onChange(tags.filter((t) => t !== tagToRemove));
  };

  const handleAddSuggestion = (rawTag: string) => {
    const normalized = normalizeTag(rawTag);
    if (!normalized || tags.includes(normalized)) return;
    onChange([...tags, normalized]);
  };

  const availableSuggestions = Array.from(
    new Set([...suggestions, ...DEFAULT_SUGGESTIONS])
  )
    .map(normalizeTag)
    .filter((t): t is string => t !== null && !tags.includes(t))
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
        Tags (optional)
      </label>

      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Hash
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
          />
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={commitDraft}
            placeholder="Add labels like #vacation, #work"
            aria-label="Add custom transaction tags"
            className={`w-full bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 rounded-xl pl-8 pr-3 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500/50 focus:bg-white dark:focus:bg-slate-900 transition-all ${
              compact ? "py-1.5" : "py-2"
            }`}
          />
        </div>
        <button
          type="button"
          onMouseDown={(e) => {
            // Prevent blur race before click fires
            e.preventDefault();
          }}
          onClick={commitDraft}
          disabled={!draft.trim()}
          className={`px-3 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 disabled:opacity-45 rounded-xl text-xs font-semibold border border-slate-200/60 dark:border-slate-700 transition-colors flex items-center gap-1 cursor-pointer shrink-0 ${
            compact ? "py-1.5" : "py-2"
          }`}
        >
          <Plus size={12} />
          <span>Add</span>
        </button>
      </div>

      {/* Selected tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-400/20"
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                aria-label={`Remove tag ${tag}`}
                className="text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-100 rounded-full cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Quick suggestions */}
      {availableSuggestions.length > 0 && (
        <div className="flex items-center flex-wrap gap-1 pt-0.5">
          <span className="text-[10px] text-slate-400 mr-0.5">Quick:</span>
          {availableSuggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleAddSuggestion(tag)}
              className="px-2 py-0.5 text-[10px] font-medium rounded-lg bg-slate-50 dark:bg-slate-900/60 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-100 dark:border-slate-800 transition-colors cursor-pointer"
            >
              +{tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
