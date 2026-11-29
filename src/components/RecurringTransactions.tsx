import { useState, FormEvent } from "react";
import {
  Repeat,
  Plus,
  Pause,
  Play,
  Trash2,
  Pencil,
  Check,
  X,
  CalendarClock,
  DollarSign,
  FileText,
} from "lucide-react";
import {
  RecurringTransaction,
  TransactionCategory,
  TransactionType,
} from "../types";
import { categoryConfig } from "./TransactionList";
import TagInput from "./TagInput";
import {
  formatOrdinal,
  getEffectiveDayForMonth,
  getLocalTodayParts,
} from "../utils/recurring";

interface RecurringTransactionsProps {
  rules: RecurringTransaction[];
  onAddRule: (
    rule: Omit<RecurringTransaction, "id" | "createdAt">,
    logCurrentMonthNow: boolean
  ) => void;
  onUpdateRule: (rule: RecurringTransaction) => void;
  onToggleRule: (id: string) => void;
  onDeleteRule: (id: string) => void;
  onLogNow?: (id: string) => void;
  availableTags?: string[];
}

export default function RecurringTransactions({
  rules,
  onAddRule,
  onUpdateRule,
  onToggleRule,
  onDeleteRule,
  onLogNow,
  availableTags = [],
}: RecurringTransactionsProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);

  const [type, setType] = useState<TransactionType>("expense");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [dayOfMonth, setDayOfMonth] = useState<number>(() => new Date().getDate());
  const [category, setCategory] = useState<TransactionCategory>("Utilities");
  const [tags, setTags] = useState<string[]>([]);
  const [logCurrentMonth, setLogCurrentMonth] = useState(true);

  const { day: todayDay, monthKey, daysInMonth, monthShort } = getLocalTodayParts();

  const resetForm = () => {
    setEditingRuleId(null);
    setType("expense");
    setNote("");
    setAmount("");
    setDayOfMonth(todayDay);
    setCategory("Utilities");
    setTags([]);
    setLogCurrentMonth(true);
    setIsFormOpen(false);
  };

  const handleOpenNew = () => {
    setEditingRuleId(null);
    setType("expense");
    setNote("");
    setAmount("");
    setDayOfMonth(todayDay);
    setCategory("Utilities");
    setTags([]);
    setLogCurrentMonth(true);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (rule: RecurringTransaction) => {
    setEditingRuleId(rule.id);
    setType(rule.type);
    setNote(rule.note);
    setAmount(rule.amount.toString());
    setDayOfMonth(rule.dayOfMonth);
    setCategory(rule.category);
    setTags(rule.tags || []);
    setIsFormOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!note.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;

    const clampedDay = Math.min(31, Math.max(1, dayOfMonth));

    if (editingRuleId) {
      const existing = rules.find((r) => r.id === editingRuleId);
      if (existing) {
        onUpdateRule({
          ...existing,
          note: note.trim(),
          amount: parsedAmount,
          type,
          category,
          dayOfMonth: clampedDay,
          tags: tags.length > 0 ? tags : undefined,
        });
      }
    } else {
      const effectiveDay = getEffectiveDayForMonth(clampedDay, daysInMonth);
      const shouldLogNow =
        effectiveDay === todayDay || (effectiveDay < todayDay && logCurrentMonth);

      onAddRule(
        {
          note: note.trim(),
          amount: parsedAmount,
          type,
          category,
          dayOfMonth: clampedDay,
          active: true,
          tags: tags.length > 0 ? tags : undefined,
        },
        shouldLogNow
      );
    }

    resetForm();
  };

  const activeExpenses = rules
    .filter((r) => r.active && r.type === "expense")
    .reduce((sum, r) => sum + r.amount, 0);

  const activeIncome = rules
    .filter((r) => r.active && r.type === "income")
    .reduce((sum, r) => sum + r.amount, 0);

  const activeCount = rules.filter((r) => r.active).length;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(val);

  const effectiveSelectedDay = getEffectiveDayForMonth(dayOfMonth, daysInMonth);

  const sortedRules = [...rules].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return a.dayOfMonth - b.dayOfMonth;
  });

  return (
    <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col gap-5 transition-colors duration-200">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 bg-violet-50 dark:bg-violet-500/15 text-violet-500 dark:text-violet-300 rounded-xl shrink-0">
            <Repeat size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold font-display text-slate-800 dark:text-slate-100 truncate">
              Recurring Bills &amp; Subs
            </h3>
            <p className="text-xs text-slate-400 tabular-nums">
              {activeCount} active
              <span aria-hidden="true"> · </span>
              {formatCurrency(activeExpenses)}/mo bills
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (isFormOpen ? resetForm() : handleOpenNew())}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            isFormOpen
              ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              : "bg-slate-800 dark:bg-indigo-500 text-white hover:bg-slate-900 dark:hover:bg-indigo-400 shadow-xs"
          }`}
        >
          {isFormOpen ? <X size={14} /> : <Plus size={14} />}
          <span>{isFormOpen ? "Close" : "Add Rule"}</span>
        </button>
      </div>

      {/* Inline Create / Edit Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-4 bg-slate-50/80 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 rounded-2xl flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {editingRuleId ? "Edit Recurring Rule" : "New Monthly Recurring Rule"}
            </span>
          </div>

          {/* Type Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/40 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setType("expense");
                if (category === "Salary") setCategory("Utilities");
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                type === "expense"
                  ? "bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 shadow-2xs"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              Subscription / Bill
            </button>
            <button
              type="button"
              onClick={() => {
                setType("income");
                setCategory("Salary");
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                type === "income"
                  ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 shadow-2xs"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              Recurring Income
            </button>
          </div>

          {/* Note */}
          <div>
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Name / Description
            </label>
            <div className="relative">
              <FileText
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              />
              <input
                type="text"
                required
                placeholder={
                  type === "expense"
                    ? "e.g. Spotify Duo, Apartment Rent, Gym"
                    : "e.g. Monthly Salary, Freelance Retainer"
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-500/40"
              />
            </div>
          </div>

          {/* Amount & Day of Month */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Amount ($)
              </label>
              <div className="relative">
                <DollarSign
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-500/40"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Day of Month
              </label>
              <div className="relative">
                <CalendarClock
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
                />
                <select
                  value={dayOfMonth}
                  onChange={(e) => setDayOfMonth(Number(e.target.value))}
                  aria-label="Day of month"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-500/40 cursor-pointer"
                >
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {formatOrdinal(d)} of month
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {dayOfMonth >= 29 && (
            <p className="text-[11px] text-slate-400">
              In shorter months, this runs automatically on the last day of the month.
            </p>
          )}

          {/* Category */}
          <div>
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Category
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {Object.entries(categoryConfig).map(([catName, config]) => {
                if (type === "expense" && catName === "Salary") return null;
                if (type === "income" && catName !== "Salary" && catName !== "Other") {
                  return null;
                }
                const Icon = config.icon;
                const isSelected = category === catName;
                return (
                  <button
                    key={catName}
                    type="button"
                    onClick={() => setCategory(catName as TransactionCategory)}
                    className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? `${config.bg} border-current`
                        : "bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200/70 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Icon size={14} />
                    <span className="text-[10px] font-semibold mt-1 truncate max-w-full">
                      {catName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Tags */}
          <TagInput
            tags={tags}
            onChange={setTags}
            suggestions={availableTags}
            compact
          />

          {/* Schedule timing hint when creating */}
          {!editingRuleId && (
            <div className="pt-1">
              {effectiveSelectedDay === todayDay && (
                <p className="text-xs text-indigo-600 dark:text-indigo-300 font-medium">
                  Due today ({monthShort} {effectiveSelectedDay}) — this entry will be generated immediately.
                </p>
              )}
              {effectiveSelectedDay < todayDay && (
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={logCurrentMonth}
                    onChange={(e) => setLogCurrentMonth(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-300"
                  />
                  <span>
                    Log this month&apos;s entry ({monthShort} {effectiveSelectedDay}) right now
                  </span>
                </label>
              )}
              {effectiveSelectedDay > todayDay && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Scheduled for {monthShort} {effectiveSelectedDay} — will auto-generate on that date.
                </p>
              )}
            </div>
          )}

          {/* Save / Cancel */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!note.trim() || !amount}
              className="flex-1 py-2 bg-slate-800 dark:bg-indigo-500 hover:bg-slate-900 dark:hover:bg-indigo-400 disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white disabled:text-slate-400 dark:disabled:text-slate-600 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check size={14} />
              <span>{editingRuleId ? "Save Changes" : "Save Recurring Rule"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Monthly Totals Divider Summary */}
      {rules.length > 0 && (
        <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800 py-3">
          <div className="pr-3">
            <span className="text-[11px] font-medium text-slate-400 block">
              Monthly Outgoing
            </span>
            <span className="text-sm font-bold text-rose-500 dark:text-rose-400 tabular-nums mt-0.5 block">
              -{formatCurrency(activeExpenses)}
            </span>
          </div>
          <div className="pl-4">
            <span className="text-[11px] font-medium text-slate-400 block">
              Monthly Incoming
            </span>
            <span className="text-sm font-bold text-emerald-500 dark:text-emerald-400 tabular-nums mt-0.5 block">
              +{formatCurrency(activeIncome)}
            </span>
          </div>
        </div>
      )}

      {/* Rules List */}
      {sortedRules.length === 0 ? (
        <div className="py-8 text-center flex flex-col items-center justify-center">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/70 text-slate-400 rounded-2xl mb-2.5">
            <Repeat size={24} />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No recurring bills yet</p>
          <p className="text-xs text-slate-400 max-w-[240px] mt-1">
            Add rent, subscriptions, or paychecks to auto-generate ledger entries each month.
          </p>
          {!isFormOpen && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="mt-3 px-4 py-2 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-600 dark:text-indigo-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Add First Recurring Rule
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
          {sortedRules.map((rule) => {
            const config = categoryConfig[rule.category] || categoryConfig.Other;
            const Icon = config.icon;
            const isExpense = rule.type === "expense";
            const effectiveDay = getEffectiveDayForMonth(rule.dayOfMonth, daysInMonth);
            const loggedThisMonth = rule.lastGeneratedMonth === monthKey;

            let statusLabel = "";
            let statusClass = "text-slate-400";
            if (!rule.active) {
              statusLabel = "Paused";
              statusClass = "text-amber-600 dark:text-amber-300";
            } else if (loggedThisMonth) {
              statusLabel = `Logged ${monthShort} ${effectiveDay}`;
              statusClass = "text-emerald-600 dark:text-emerald-400";
            } else if (effectiveDay <= todayDay) {
              statusLabel = "Due today";
              statusClass = "text-indigo-600 dark:text-indigo-300";
            } else {
              const daysUntil = effectiveDay - todayDay;
              statusLabel =
                daysUntil === 1
                  ? "Due tomorrow"
                  : `Next ${monthShort} ${effectiveDay}`;
              statusClass = "text-slate-500 dark:text-slate-400";
            }

            return (
              <div
                key={rule.id}
                className={`group flex items-center justify-between gap-3 p-3 rounded-2xl border transition-all ${
                  rule.active
                    ? "bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-100/70 dark:border-slate-800/60"
                    : "bg-slate-50/30 dark:bg-slate-900/30 border-slate-100/40 dark:border-slate-800/30 opacity-65"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-2 rounded-xl border shrink-0 ${config.bg}`}>
                    <Icon size={15} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 block truncate">
                      {rule.note}
                    </span>
                    <div className="flex items-center flex-wrap gap-1.5 text-[11px] text-slate-400">
                      <span>{rule.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Every {formatOrdinal(rule.dayOfMonth)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${statusClass}`}>
                        {statusLabel}
                      </span>
                      {rule.tags && rule.tags.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-indigo-500 dark:text-indigo-300 font-medium">
                            {rule.tags.join(" ")}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm font-bold font-display tabular-nums ${
                      isExpense ? "text-rose-500 dark:text-rose-400" : "text-emerald-500 dark:text-emerald-400"
                    }`}
                  >
                    {isExpense ? "-" : "+"}
                    {formatCurrency(rule.amount)}
                  </span>

                  <div className="flex items-center gap-0.5">
                    {rule.active && !loggedThisMonth && onLogNow && (
                      <button
                        type="button"
                        onClick={() => onLogNow(rule.id)}
                        title={`Log ${monthShort} entry now`}
                        aria-label={`Log ${rule.note} for ${monthShort} now`}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 rounded-lg transition-colors cursor-pointer"
                      >
                        <Check size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleRule(rule.id)}
                      title={rule.active ? "Pause recurring rule" : "Resume recurring rule"}
                      aria-label={rule.active ? `Pause ${rule.note}` : `Resume ${rule.note}`}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 rounded-lg transition-colors cursor-pointer"
                    >
                      {rule.active ? <Pause size={13} /> : <Play size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(rule)}
                      title="Edit recurring rule"
                      aria-label={`Edit ${rule.note}`}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 rounded-lg transition-colors cursor-pointer"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRule(rule.id)}
                      title="Delete recurring rule"
                      aria-label={`Delete ${rule.note}`}
                      className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
