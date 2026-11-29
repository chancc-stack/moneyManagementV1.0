import { useState, useMemo, useRef, useEffect, FormEvent } from "react";
import {
  PlusCircle,
  Calendar,
  DollarSign,
  FileText,
  History,
  ChevronDown,
  Check,
} from "lucide-react";
import { Transaction, TransactionCategory, TransactionType } from "../types";
import { categoryConfig } from "./TransactionList";
import TagInput from "./TagInput";
import { extractHashtags } from "../utils/tags";

interface ManualEntryFormProps {
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
  availableTags?: string[];
  transactions?: Transaction[];
}

interface RecentNoteOption {
  note: string;
  count: number;
  latestDate: string;
}

export default function ManualEntryForm({
  onAddTransaction,
  availableTags = [],
  transactions = [],
}: ManualEntryFormProps) {
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<TransactionType>("expense");
  const [category, setCategory] = useState<TransactionCategory>("Food");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [tags, setTags] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState(false);
  const [showRecentNotes, setShowRecentNotes] = useState(false);

  const recentNotesRef = useRef<HTMLDivElement>(null);

  const recentNotesForCategory = useMemo<RecentNoteOption[]>(() => {
    const noteMap = new Map<string, RecentNoteOption>();

    transactions.forEach((tx) => {
      if (tx.category !== category || tx.type !== type) return;
      const trimmed = tx.note.trim();
      if (!trimmed) return;

      const key = trimmed.toLowerCase();
      const existing = noteMap.get(key);
      if (!existing) {
        noteMap.set(key, {
          note: trimmed,
          count: 1,
          latestDate: tx.date,
        });
      } else {
        existing.count += 1;
        if (tx.date >= existing.latestDate) {
          existing.latestDate = tx.date;
          existing.note = trimmed;
        }
      }
    });

    return Array.from(noteMap.values())
      .sort(
        (a, b) =>
          b.count - a.count ||
          b.latestDate.localeCompare(a.latestDate) ||
          a.note.localeCompare(b.note)
      )
      .slice(0, 8);
  }, [transactions, category, type]);

  useEffect(() => {
    setShowRecentNotes(false);
  }, [category, type]);

  useEffect(() => {
    if (!showRecentNotes) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        recentNotesRef.current &&
        !recentNotesRef.current.contains(event.target as Node)
      ) {
        setShowRecentNotes(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowRecentNotes(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showRecentNotes]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!note.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;

    const noteHashtags = extractHashtags(note);
    const mergedTags = Array.from(new Set([...tags, ...noteHashtags]));

    onAddTransaction({
      note: note.trim(),
      amount: parsedAmount,
      type,
      category,
      date,
      tags: mergedTags.length > 0 ? mergedTags : undefined,
    });

    // Reset fields
    setNote("");
    setAmount("");
    setTags([]);
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 2000);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col gap-4 relative transition-colors duration-200"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Manual Entry</h3>
        <span className="text-[10px] bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-400 px-2 py-0.5 rounded-md uppercase font-bold tracking-wider">
          Quick Log
        </span>
      </div>

      {/* Expense vs Income Toggle */}
      <div className="flex bg-slate-100 dark:bg-slate-900/70 p-1 rounded-2xl border border-slate-200/40 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            setType("expense");
            // Set sensible category defaults
            if (category === "Salary") setCategory("Food");
          }}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            type === "expense"
              ? "bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 shadow-sm border border-rose-200/30 dark:border-rose-400/20"
              : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          }`}
        >
          Expense
        </button>
        <button
          type="button"
          onClick={() => {
            setType("income");
            setCategory("Salary");
          }}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            type === "income"
              ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 shadow-sm border border-emerald-200/30 dark:border-emerald-400/20"
              : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          }`}
        >
          Income
        </button>
      </div>

      {/* Grid Inputs */}
      <div className="grid grid-cols-2 gap-3.5 text-xs">
        {/* Description & Recent Notes Dropdown */}
        <div className="col-span-2 relative" ref={recentNotesRef}>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Description / Item Note
            </label>

            <button
              type="button"
              onClick={() => setShowRecentNotes((prev) => !prev)}
              aria-expanded={showRecentNotes}
              aria-haspopup="listbox"
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                showRecentNotes
                  ? "bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border-indigo-200 dark:border-indigo-400/30"
                  : "bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-slate-200/60 dark:border-slate-800 hover:text-indigo-600 dark:hover:text-indigo-300 hover:border-indigo-200 dark:hover:border-indigo-400/30"
              }`}
            >
              <History size={11} />
              <span>Recent Notes</span>
              {recentNotesForCategory.length > 0 && (
                <span className="px-1 rounded bg-indigo-100/80 dark:bg-indigo-500/25 text-indigo-600 dark:text-indigo-200 tabular-nums">
                  {recentNotesForCategory.length}
                </span>
              )}
              <ChevronDown
                size={11}
                className={`transition-transform duration-150 ${
                  showRecentNotes ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          <div className="relative">
            <FileText size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder="e.g. Weekly Groceries, Gas station"
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500/50 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
          </div>

          {showRecentNotes && (
            <div
              role="listbox"
              aria-label={`Recent notes for ${category}`}
              className="absolute left-0 right-0 top-full mt-1.5 z-20 bg-white dark:bg-[#192033] border border-slate-200/80 dark:border-slate-700/80 rounded-2xl shadow-lg p-1.5 max-h-52 overflow-y-auto"
            >
              <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Most Used in {category}</span>
                <span>Freq</span>
              </div>

              {recentNotesForCategory.length === 0 ? (
                <p className="px-2.5 py-2.5 text-[11px] text-slate-400 dark:text-slate-500">
                  No past notes saved under {category} yet.
                </p>
              ) : (
                <div className="space-y-0.5">
                  {recentNotesForCategory.map((item) => {
                    const isSelected =
                      note.trim().toLowerCase() === item.note.toLowerCase();
                    return (
                      <button
                        key={item.note}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setNote(item.note);
                          setShowRecentNotes(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 font-semibold"
                            : "text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          {isSelected && (
                            <Check
                              size={12}
                              className="text-indigo-500 dark:text-indigo-300 shrink-0"
                            />
                          )}
                          <span className="truncate">{item.note}</span>
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {item.count}x
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Amount */}
        <div className="relative">
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
            Amount ($)
          </label>
          <div className="relative">
            <DollarSign size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="number"
              step="0.01"
              required
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500/50 focus:bg-white dark:focus:bg-slate-900 transition-all tabular-nums"
            />
          </div>
        </div>

        {/* Date */}
        <div className="relative">
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
            Transaction Date
          </label>
          <div className="relative">
            <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500/50 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Category selector */}
      <div className="flex flex-col gap-1.5">
        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
          Select Category
        </label>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {Object.entries(categoryConfig).map(([catName, config]) => {
            const isSelected = category === catName;
            const Icon = config.icon;
            // Income can select salary, expense defaults away from salary
            if (type === "expense" && catName === "Salary") return null;
            if (type === "income" && catName !== "Salary" && catName !== "Other") return null;

            return (
              <button
                key={catName}
                type="button"
                onClick={() => setCategory(catName as TransactionCategory)}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? `${config.bg} border-current scale-105 shadow-2xs`
                    : "bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                }`}
                title={catName}
              >
                <Icon size={16} />
                <span className="text-[9px] font-semibold mt-1 truncate max-w-full">{catName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Tags Input */}
      <TagInput
        tags={tags}
        onChange={setTags}
        suggestions={availableTags}
      />

      {/* Submit Button */}
      <button
        type="submit"
        disabled={!note.trim() || !amount}
        className="w-full py-3 bg-slate-800 dark:bg-indigo-500 hover:bg-slate-900 dark:hover:bg-indigo-400 disabled:bg-slate-100 dark:disabled:bg-slate-800 text-white disabled:text-slate-400 dark:disabled:text-slate-600 rounded-2xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 mt-2 cursor-pointer"
      >
        <PlusCircle size={15} />
        <span>Add to Ledger</span>
      </button>

      {/* Successful Adding Toast */}
      {successMsg && (
        <div className="absolute inset-0 bg-emerald-50/95 dark:bg-[#152524]/95 border border-emerald-100 dark:border-emerald-500/30 rounded-3xl flex flex-col items-center justify-center gap-1 text-emerald-600 dark:text-emerald-300 animate-fade-in z-10">
          <PlusCircle size={32} className="animate-bounce" />
          <span className="font-bold text-sm">Transaction Saved!</span>
          <span className="text-xs text-emerald-500/80 dark:text-emerald-300/80">Logged to your ledger history</span>
        </div>
      )}
    </form>
  );
}
