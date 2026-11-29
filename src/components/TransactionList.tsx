import { useMemo, useState } from "react";
import {
  Utensils,
  Bus,
  Lightbulb,
  Tv,
  ShoppingBag,
  Briefcase,
  Sparkles,
  Search,
  Trash2,
  Calendar,
  Inbox,
  X,
  Repeat,
  Tag,
} from "lucide-react";
import { Transaction } from "../types";
import TagInput from "./TagInput";
import { normalizeTag } from "../utils/tags";

// Category style mappings using pastel shades
export const categoryConfig = {
  Food: {
    bg: "bg-amber-100/80 text-amber-600 border-amber-200/50 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/20",
    icon: Utensils,
    label: "Food",
  },
  Transport: {
    bg: "bg-sky-100/80 text-sky-600 border-sky-200/50 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/20",
    icon: Bus,
    label: "Transport",
  },
  Utilities: {
    bg: "bg-yellow-100/80 text-yellow-700 border-yellow-200/50 dark:bg-yellow-500/15 dark:text-yellow-300 dark:border-yellow-400/20",
    icon: Lightbulb,
    label: "Utilities",
  },
  Entertainment: {
    bg: "bg-purple-100/80 text-purple-600 border-purple-200/50 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-400/20",
    icon: Tv,
    label: "Entertainment",
  },
  Shopping: {
    bg: "bg-pink-100/80 text-pink-600 border-pink-200/50 dark:bg-pink-500/15 dark:text-pink-300 dark:border-pink-400/20",
    icon: ShoppingBag,
    label: "Shopping",
  },
  Salary: {
    bg: "bg-emerald-100/80 text-emerald-600 border-emerald-200/50 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/20",
    icon: Briefcase,
    label: "Salary",
  },
  Other: {
    bg: "bg-teal-100/80 text-teal-600 border-teal-200/50 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/20",
    icon: Sparkles,
    label: "Other",
  },
};

interface TransactionListProps {
  transactions: Transaction[];
  onDeleteTransaction: (id: string) => void;
  onUpdateTransactionTags?: (id: string, tags: string[]) => void;
  availableTags?: string[];
  selectedDate?: string | null;
  onSelectDate?: (date: string | null) => void;
}

export default function TransactionList({
  transactions,
  onDeleteTransaction,
  onUpdateTransactionTags,
  availableTags = [],
  selectedDate,
  onSelectDate,
}: TransactionListProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [editingTagsTxId, setEditingTagsTxId] = useState<string | null>(null);

  // Format date helper
  const formatDateHeader = (dateStr: string) => {
    try {
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);

      const d = new Date(dateStr + "T00:00:00");
      if (d.toDateString() === today.toDateString()) {
        return "Today";
      } else if (d.toDateString() === yesterday.toDateString()) {
        return "Yesterday";
      }
      return d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Format amount
  const formatAmount = (tx: Transaction) => {
    const formatted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(tx.amount);
    return tx.type === "expense" ? `-${formatted}` : `+${formatted}`;
  };

  // Build Tag Cloud from all transaction tags with counts
  const tagCloud = useMemo(() => {
    const counts = new Map<string, number>();
    transactions.forEach((tx) => {
      const uniqueTxTags = new Set(
        (tx.tags || [])
          .map(normalizeTag)
          .filter((tag): tag is string => tag !== null)
      );
      uniqueTxTags.forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });

    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [transactions]);

  // Filter logic: supports multi-keyword matching across note content, category, tags, type, amount, and date
  const searchTokens = search
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const filteredTransactions = transactions.filter((tx) => {
    const normalizedTxTags = (tx.tags || [])
      .map(normalizeTag)
      .filter((t): t is string => t !== null);

    const searchableText = [
      tx.note,
      tx.category,
      tx.type,
      tx.amount.toFixed(2),
      tx.date,
      formatDateHeader(tx.date),
      tx.recurringId ? "recurring auto" : "",
      normalizedTxTags.join(" "),
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      searchTokens.length === 0 ||
      searchTokens.every((token) => searchableText.includes(token));
    const matchesCategory = selectedCategory === "All" || tx.category === selectedCategory;
    const matchesType = typeFilter === "All" || tx.type === typeFilter;
    const matchesDate = !selectedDate || tx.date === selectedDate;
    const matchesTag = !selectedTag || normalizedTxTags.includes(selectedTag);
    return matchesSearch && matchesCategory && matchesType && matchesDate && matchesTag;
  });

  const hasActiveFilters =
    search.trim().length > 0 ||
    selectedCategory !== "All" ||
    typeFilter !== "All" ||
    Boolean(selectedDate) ||
    Boolean(selectedTag);

  const handleClearFilters = () => {
    setSearch("");
    setSelectedCategory("All");
    setTypeFilter("All");
    setSelectedTag(null);
    onSelectDate?.(null);
  };

  // Group by date
  const groupedTransactions: { [key: string]: Transaction[] } = {};
  // Sort transactions by date descending, then id descending
  const sortedTx = [...filteredTransactions].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) return dateCompare;
    return b.id.localeCompare(a.id);
  });

  sortedTx.forEach((tx) => {
    if (!groupedTransactions[tx.date]) {
      groupedTransactions[tx.date] = [];
    }
    groupedTransactions[tx.date].push(tx);
  });

  const categories = ["All", ...Object.keys(categoryConfig)];

  return (
    <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col h-full min-h-[450px] transition-colors duration-200">
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold font-display text-slate-800 dark:text-slate-100">Ledger History</h3>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 rounded-full border border-slate-100 dark:border-slate-700/60 tabular-nums">
            {filteredTransactions.length} {filteredTransactions.length === 1 ? "item" : "items"}
          </span>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
            size={16}
          />
          <input
            type="search"
            aria-label="Search transactions by keyword, category, or note"
            placeholder="Search by keyword, category, or note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && search) {
                setSearch("");
              }
            }}
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 rounded-2xl text-sm text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-500/40 focus:border-indigo-200 dark:focus:border-indigo-500/40 transition-all placeholder-slate-400 dark:placeholder-slate-500 [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 rounded-full transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Selected Date Filter Banner */}
        {selectedDate && (
          <div className="flex items-center justify-between p-2.5 bg-indigo-50/80 dark:bg-indigo-500/15 border border-indigo-100 dark:border-indigo-400/20 rounded-2xl text-xs text-indigo-600 dark:text-indigo-300 font-medium animate-fade-in">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} />
              <span>Filtered to: <strong>{selectedDate}</strong></span>
            </span>
            {onSelectDate && (
              <button
                onClick={() => onSelectDate(null)}
                className="text-xs font-bold hover:text-indigo-800 dark:hover:text-indigo-200 underline transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Expense / Income quick filter tabs */}
        <div className="flex bg-slate-50 dark:bg-slate-900/70 p-1 rounded-xl border border-slate-100/50 dark:border-slate-800">
          {["All", "expense", "income"].map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg capitalize transition-all cursor-pointer ${
                typeFilter === t
                  ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-xs border border-slate-200/30 dark:border-slate-700/60"
                  : "text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              {t === "expense" ? "Expenses" : t === "income" ? "Income" : "All"}
            </button>
          ))}
        </div>

        {/* Category filters */}
        <div className="flex gap-1.5 overflow-x-auto py-1 scrollbar-none -mx-2 px-2 mask-linear">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all duration-200 shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-slate-800 dark:bg-indigo-500 text-white border-slate-800 dark:border-indigo-500"
                    : "bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-100 dark:border-slate-800"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Tag Cloud Filter */}
        <div className="p-3 bg-slate-50/70 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Tag size={11} className="text-indigo-400 dark:text-indigo-300" />
              <span>Tag Cloud</span>
            </span>
            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="text-[10px] font-bold text-indigo-500 dark:text-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-200 cursor-pointer"
              >
                Clear tag
              </button>
            )}
          </div>

          {tagCloud.length === 0 ? (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              No tags yet. Add labels like #vacation or #work when logging or click the tag icon on any row.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {tagCloud.map(({ tag, count }) => {
                const isActive = selectedTag === tag;
                const weightClass =
                  count >= 3
                    ? "text-xs font-bold px-2.5 py-1"
                    : count === 2
                      ? "text-[11px] font-semibold px-2.5 py-1"
                      : "text-[11px] font-medium px-2 py-0.5";

                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(isActive ? null : tag)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-1 rounded-full border transition-all cursor-pointer ${weightClass} ${
                      isActive
                        ? "bg-indigo-500 text-white border-indigo-500 shadow-xs"
                        : "bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/80 hover:border-indigo-200 dark:hover:border-indigo-400/40 hover:text-indigo-600 dark:hover:text-indigo-300"
                    }`}
                  >
                    <span>{tag}</span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        isActive
                          ? "text-indigo-100"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Transaction List scrollable section */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-5 max-h-[500px]">
        {Object.keys(groupedTransactions).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/70 text-slate-400 rounded-3xl mb-3">
              <Inbox size={32} />
            </div>
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">No transactions found</h4>
            <p className="text-xs text-slate-400 dark:text-slate-400 max-w-[220px] mt-1">
              {hasActiveFilters
                ? "No ledger entries match your current search or active filters."
                : "Try using the AI input or manual form to record some transactions."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-3 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 rounded-xl transition-colors cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          Object.keys(groupedTransactions).map((date) => (
            <div key={date} className="space-y-2">
              {/* Date Header */}
              <div className="flex items-center gap-2 px-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
                <Calendar size={12} />
                <span>{formatDateHeader(date)}</span>
              </div>

              {/* Transactions on this Date */}
              <div className="space-y-1.5">
                {groupedTransactions[date].map((tx) => {
                  const config = categoryConfig[tx.category] || categoryConfig.Other;
                  const Icon = config.icon;
                  const isExpense = tx.type === "expense";
                  const isEditingTags = editingTagsTxId === tx.id;
                  const normalizedTxTags = (tx.tags || [])
                    .map(normalizeTag)
                    .filter((t): t is string => t !== null);

                  return (
                    <div
                      key={tx.id}
                      className="group flex flex-col gap-2.5 p-3.5 bg-slate-50/40 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-100/30 dark:border-slate-800/60 hover:border-slate-100 dark:hover:border-slate-700/70 rounded-2xl transition-all duration-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Circle Pastel Icon */}
                          <div className={`p-2.5 rounded-xl border shrink-0 ${config.bg}`}>
                            <Icon size={16} />
                          </div>
                          <div className="min-w-0">
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 block truncate leading-tight">
                              {tx.note || tx.category}
                            </span>
                            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-400 inline-flex items-center gap-1">
                              <span>{tx.category}</span>
                              {tx.recurringId && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-0.5 text-violet-500 dark:text-violet-300">
                                    <Repeat size={10} />
                                    <span>Recurring</span>
                                  </span>
                                </>
                              )}
                            </span>
                            {normalizedTxTags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {normalizedTxTags.map((tag) => {
                                  const isTagActive = selectedTag === tag;
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => setSelectedTag(isTagActive ? null : tag)}
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors cursor-pointer ${
                                        isTagActive
                                          ? "bg-indigo-500 text-white border-indigo-500"
                                          : "bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-100 dark:border-indigo-400/20 hover:bg-indigo-100 dark:hover:bg-indigo-500/25"
                                      }`}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-sm font-bold font-display tabular-nums mr-1 ${
                              isExpense
                                ? "text-rose-500 dark:text-rose-400"
                                : "text-emerald-500 dark:text-emerald-400"
                            }`}
                          >
                            {formatAmount(tx)}
                          </span>

                          {/* Tag Edit Button */}
                          {onUpdateTransactionTags && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingTagsTxId(isEditingTags ? null : tx.id)
                              }
                              className={`p-1.5 rounded-lg transition-all duration-200 cursor-pointer ${
                                isEditingTags
                                  ? "bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 opacity-100"
                                  : "text-slate-300 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                              }`}
                              title={isEditingTags ? "Done editing tags" : "Edit tags"}
                              aria-label={isEditingTags ? "Done editing tags" : "Edit tags"}
                            >
                              <Tag size={13} />
                            </button>
                          )}

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx.id)}
                            className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-lg opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-all duration-200 cursor-pointer"
                            title="Delete transaction"
                            aria-label="Delete transaction"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {isEditingTags && onUpdateTransactionTags && (
                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                          <TagInput
                            compact
                            tags={normalizedTxTags}
                            onChange={(nextTags) =>
                              onUpdateTransactionTags(tx.id, nextTags)
                            }
                            suggestions={availableTags}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
