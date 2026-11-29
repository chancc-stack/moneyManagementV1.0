import { useEffect, useMemo, useState } from "react";
import {
  X,
  FileBarChart2,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Copy,
  Check,
  Inbox,
} from "lucide-react";
import { Transaction, TransactionCategory } from "../types";
import { categoryConfig } from "./TransactionList";
import { getLocalTodayParts } from "../utils/recurring";

interface MonthlySummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  monthlyBudget: number;
}

export default function MonthlySummaryModal({
  isOpen,
  onClose,
  transactions,
  monthlyBudget,
}: MonthlySummaryModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const report = useMemo(() => {
    const now = new Date();
    const { monthKey } = getLocalTodayParts(now);
    const monthLabel = now.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    const monthTransactions = transactions.filter((tx) =>
      tx.date.startsWith(monthKey)
    );

    let totalSpending = 0;
    let totalIncome = 0;
    let expenseCount = 0;
    let incomeCount = 0;

    const categoryMap: Record<
      string,
      { category: TransactionCategory; amount: number; count: number }
    > = {};

    monthTransactions.forEach((tx) => {
      if (tx.type === "expense") {
        totalSpending += tx.amount;
        expenseCount += 1;
        if (!categoryMap[tx.category]) {
          categoryMap[tx.category] = {
            category: tx.category,
            amount: 0,
            count: 0,
          };
        }
        categoryMap[tx.category].amount += tx.amount;
        categoryMap[tx.category].count += 1;
      } else {
        totalIncome += tx.amount;
        incomeCount += 1;
      }
    });

    const sortedCategories = Object.values(categoryMap).sort(
      (a, b) => b.amount - a.amount
    );
    const topCategories = sortedCategories.slice(0, 3);
    const otherCategories = sortedCategories.slice(3);
    const otherCategoriesTotal = otherCategories.reduce(
      (sum, c) => sum + c.amount,
      0
    );

    const netSavings = totalIncome - totalSpending;

    // Calculate savings vs spending percentages cleanly
    let spendingPercent = 0;
    let savingsPercent = 0;
    let barSpendingWidth = 0;
    let barSavingsWidth = 0;
    const hasIncome = totalIncome > 0;
    const isDeficit = netSavings < 0;

    if (hasIncome) {
      spendingPercent = (totalSpending / totalIncome) * 100;
      savingsPercent = (netSavings / totalIncome) * 100;

      if (netSavings >= 0) {
        barSpendingWidth = Math.min(100, Math.max(0, spendingPercent));
        barSavingsWidth = Math.max(0, 100 - barSpendingWidth);
      } else {
        // Overspent relative to income: show full bar as spending
        barSpendingWidth = 100;
        barSavingsWidth = 0;
      }
    } else if (totalSpending > 0) {
      spendingPercent = 100;
      savingsPercent = 0;
      barSpendingWidth = 100;
      barSavingsWidth = 0;
    }

    const budgetUsedPercent =
      monthlyBudget > 0 ? (totalSpending / monthlyBudget) * 100 : 0;

    return {
      monthKey,
      monthLabel,
      monthTransactionsCount: monthTransactions.length,
      totalSpending,
      totalIncome,
      netSavings,
      expenseCount,
      incomeCount,
      topCategories,
      otherCategoriesCount: otherCategories.length,
      otherCategoriesTotal,
      spendingPercent,
      savingsPercent,
      barSpendingWidth,
      barSavingsWidth,
      hasIncome,
      isDeficit,
      budgetUsedPercent,
    };
  }, [transactions, monthlyBudget]);

  if (!isOpen) return null;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(val);

  const handleCopyReport = async () => {
    const lines = [
      `${report.monthLabel} Spending Summary`,
      `Income: ${formatCurrency(report.totalIncome)}`,
      `Spending: ${formatCurrency(report.totalSpending)} (${report.spendingPercent.toFixed(1)}%${report.hasIncome ? " of income" : ""})`,
      `Net Savings: ${formatCurrency(report.netSavings)} (${report.hasIncome ? `${report.savingsPercent.toFixed(1)}%` : "0.0%"})`,
      "",
      "Top 3 Spending Categories:",
      ...(report.topCategories.length > 0
        ? report.topCategories.map((c, idx) => {
            const share =
              report.totalSpending > 0
                ? ((c.amount / report.totalSpending) * 100).toFixed(1)
                : "0.0";
            return `${idx + 1}. ${c.category}: ${formatCurrency(c.amount)} (${share}%)`;
          })
        : ["No expenses logged this month."]),
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors silently
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="monthly-summary-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 max-w-lg w-full shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-5 relative animate-scale-up max-h-[90vh] overflow-y-auto"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close monthly summary report"
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
        >
          <X size={15} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-8">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 rounded-2xl shrink-0">
            <FileBarChart2 size={20} />
          </div>
          <div>
            <h3
              id="monthly-summary-title"
              className="text-base font-bold font-display text-slate-800 dark:text-slate-100"
            >
              {report.monthLabel} Summary Report
            </h3>
            <p className="text-xs text-slate-400 tabular-nums">
              {report.monthTransactionsCount}{" "}
              {report.monthTransactionsCount === 1 ? "entry" : "entries"} this month
              <span aria-hidden="true"> · </span>
              {report.budgetUsedPercent.toFixed(0)}% of budget used
            </p>
          </div>
        </div>

        {/* Savings vs Spending Overview */}
        <div className="p-4 bg-slate-50/80 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 rounded-2xl flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Savings vs. Spending
            </span>
            <span className="text-[11px] font-medium text-slate-400 tabular-nums">
              {report.hasIncome
                ? `Income: ${formatCurrency(report.totalIncome)}`
                : "No income logged this month"}
            </span>
          </div>

          {/* Percentage Split Bar */}
          <div className="w-full h-3.5 bg-slate-200/70 dark:bg-slate-800 rounded-full overflow-hidden flex">
            {report.barSpendingWidth > 0 && (
              <div
                className="h-full bg-rose-300 dark:bg-rose-400/80 transition-all duration-500"
                style={{ width: `${report.barSpendingWidth}%` }}
                title={`Spending: ${report.spendingPercent.toFixed(1)}%`}
              />
            )}
            {report.barSavingsWidth > 0 && (
              <div
                className="h-full bg-emerald-300 dark:bg-emerald-400/80 transition-all duration-500"
                style={{ width: `${report.barSavingsWidth}%` }}
                title={`Savings: ${report.savingsPercent.toFixed(1)}%`}
              />
            )}
          </div>

          {/* Split Metric Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-white dark:bg-[#151B2B] rounded-xl border border-rose-100/70 dark:border-rose-400/20">
              <div className="flex items-center justify-between text-[11px] text-rose-500 dark:text-rose-300 font-medium">
                <span className="flex items-center gap-1">
                  <TrendingDown size={12} />
                  <span>Spending</span>
                </span>
                <span className="font-bold tabular-nums">
                  {report.spendingPercent.toFixed(1)}%
                </span>
              </div>
              <span className="text-base font-bold font-display text-slate-800 dark:text-slate-100 mt-1 block tabular-nums">
                {formatCurrency(report.totalSpending)}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5 tabular-nums">
                {report.expenseCount}{" "}
                {report.expenseCount === 1 ? "expense" : "expenses"}
              </span>
            </div>

            <div
              className={`p-3 bg-white dark:bg-[#151B2B] rounded-xl border ${
                report.isDeficit
                  ? "border-amber-200/80 dark:border-amber-400/25"
                  : "border-emerald-100/70 dark:border-emerald-400/20"
              }`}
            >
              <div
                className={`flex items-center justify-between text-[11px] font-medium ${
                  report.isDeficit
                    ? "text-amber-600 dark:text-amber-300"
                    : "text-emerald-600 dark:text-emerald-300"
                }`}
              >
                <span className="flex items-center gap-1">
                  {report.isDeficit ? (
                    <TrendingUp size={12} />
                  ) : (
                    <PiggyBank size={12} />
                  )}
                  <span>{report.isDeficit ? "Net Deficit" : "Savings"}</span>
                </span>
                <span className="font-bold tabular-nums">
                  {report.hasIncome
                    ? `${report.savingsPercent.toFixed(1)}%`
                    : "0.0%"}
                </span>
              </div>
              <span
                className={`text-base font-bold font-display mt-1 block tabular-nums ${
                  report.isDeficit
                    ? "text-amber-600 dark:text-amber-300"
                    : "text-slate-800 dark:text-slate-100"
                }`}
              >
                {report.netSavings >= 0
                  ? formatCurrency(report.netSavings)
                  : `-${formatCurrency(Math.abs(report.netSavings))}`}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5 tabular-nums">
                {report.hasIncome
                  ? report.isDeficit
                    ? "Spending exceeded income"
                    : "Retained from income"
                  : "Add income to track rate"}
              </span>
            </div>
          </div>
        </div>

        {/* Top 3 Categories Breakdown */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              Top 3 Spending Categories
            </h4>
            {report.topCategories.length > 0 && (
              <span className="text-[11px] text-slate-400 tabular-nums">
                Share of {formatCurrency(report.totalSpending)}
              </span>
            )}
          </div>

          {report.topCategories.length === 0 ? (
            <div className="py-8 px-4 bg-slate-50/70 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-center flex flex-col items-center">
              <Inbox size={26} className="text-slate-300 dark:text-slate-600 mb-2" />
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                No expenses recorded for {report.monthLabel}
              </span>
              <span className="text-[11px] text-slate-400 mt-0.5">
                Log an expense to generate your top categories breakdown.
              </span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {report.topCategories.map((item, idx) => {
                const config =
                  categoryConfig[item.category] || categoryConfig.Other;
                const Icon = config.icon;
                const sharePercent =
                  report.totalSpending > 0
                    ? (item.amount / report.totalSpending) * 100
                    : 0;

                return (
                  <div
                    key={item.category}
                    className="p-3 bg-slate-50/60 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 rounded-2xl flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-bold text-slate-400 w-4 tabular-nums">
                          #{idx + 1}
                        </span>
                        <div className={`p-2 rounded-xl border shrink-0 ${config.bg}`}>
                          <Icon size={14} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 block truncate">
                            {item.category}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {item.count}{" "}
                            {item.count === 1 ? "transaction" : "transactions"}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-sm font-bold font-display text-slate-800 dark:text-slate-100 block tabular-nums">
                          {formatCurrency(item.amount)}
                        </span>
                        <span className="text-[11px] font-semibold text-indigo-500 dark:text-indigo-300 block tabular-nums">
                          {sharePercent.toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-1.5 bg-slate-200/70 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-400 dark:bg-indigo-400/80 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, sharePercent)}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {report.otherCategoriesCount > 0 && (
                <p className="text-[11px] text-slate-400 px-1 tabular-nums">
                  Plus {report.otherCategoriesCount} other{" "}
                  {report.otherCategoriesCount === 1 ? "category" : "categories"}{" "}
                  totaling {formatCurrency(report.otherCategoriesTotal)}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopyReport}
            className="flex-1 py-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={14} className="text-emerald-500" />
                <span>Copied Report</span>
              </>
            ) : (
              <>
                <Copy size={14} />
                <span>Copy Summary</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-slate-800 dark:bg-indigo-500 hover:bg-slate-900 dark:hover:bg-indigo-400 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
