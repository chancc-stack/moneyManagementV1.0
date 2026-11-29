import { useState } from "react";
import { Edit3, Check, Wallet, ArrowUpRight, ArrowDownRight, FileBarChart2 } from "lucide-react";

interface BudgetOverviewProps {
  totalIncome: number;
  totalExpenses: number;
  monthlyBudget: number;
  onUpdateBudget: (newBudget: number) => void;
  onOpenSummary?: () => void;
}

export default function BudgetOverview({
  totalIncome,
  totalExpenses,
  monthlyBudget,
  onUpdateBudget,
  onOpenSummary,
}: BudgetOverviewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempBudget, setTempBudget] = useState(monthlyBudget.toString());

  const remaining = monthlyBudget - totalExpenses;
  const percentSpent = monthlyBudget > 0 ? (totalExpenses / monthlyBudget) * 100 : 0;
  
  // Format currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(val);
  };

  const handleSave = () => {
    const val = parseFloat(tempBudget);
    if (!isNaN(val) && val >= 0) {
      onUpdateBudget(val);
      setIsEditing(false);
    }
  };

  // Determine progress bar color based on spending percentage
  const getProgressColor = () => {
    if (percentSpent >= 100) return "bg-rose-300 dark:bg-rose-400/75"; // Pastel rose
    if (percentSpent >= 80) return "bg-amber-200 dark:bg-amber-300/75"; // Pastel amber
    return "bg-emerald-200 dark:bg-emerald-400/70"; // Pastel mint
  };

  return (
    <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80 transition-all duration-300 hover:shadow-md">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">Monthly Balance</span>
          <h2 className="text-2xl font-bold font-display text-slate-800 dark:text-slate-100 mt-1 tabular-nums">
            {formatCurrency(totalIncome - totalExpenses)}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {onOpenSummary && (
            <button
              type="button"
              onClick={onOpenSummary}
              className="px-3 py-2 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-600 dark:text-indigo-300 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileBarChart2 size={14} />
              <span>Summary Report</span>
            </button>
          )}
          <div className="p-3 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 rounded-2xl">
            <Wallet size={24} />
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between items-center text-xs mb-2">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Budget Spending</span>
          <span className={`font-semibold tabular-nums ${percentSpent >= 100 ? 'text-rose-500 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'}`}>
            {percentSpent.toFixed(0)}% ({formatCurrency(totalExpenses)} / {formatCurrency(monthlyBudget)})
          </span>
        </div>
        <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 rounded-full ${getProgressColor()}`}
            style={{ width: `${Math.min(percentSpent, 100)}%` }}
          />
        </div>
      </div>

      {/* Grid of details */}
      <div className="grid grid-cols-3 gap-3">
        {/* Budget Card */}
        <div className="bg-slate-50/50 dark:bg-slate-900/60 rounded-2xl p-3 border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
          <span className="text-[11px] font-medium text-slate-400 block">Total Budget</span>
          {isEditing ? (
            <div className="flex items-center gap-1 mt-1">
              <input
                type="number"
                value={tempBudget}
                onChange={(e) => setTempBudget(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
              />
              <button
                onClick={handleSave}
                className="p-1 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 rounded-lg hover:bg-emerald-200 dark:hover:bg-emerald-500/30 cursor-pointer"
              >
                <Check size={12} />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between mt-1">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-100 tabular-nums">{formatCurrency(monthlyBudget)}</span>
              <button
                onClick={() => {
                  setTempBudget(monthlyBudget.toString());
                  setIsEditing(true);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 cursor-pointer"
              >
                <Edit3 size={12} />
              </button>
            </div>
          )}
        </div>

        {/* Expenses Card */}
        <div className="bg-rose-50/40 dark:bg-rose-500/10 rounded-2xl p-3 border border-rose-100/50 dark:border-rose-400/20 flex flex-col justify-between">
          <div className="flex items-center gap-1 text-rose-500 dark:text-rose-300">
            <ArrowDownRight size={12} />
            <span className="text-[11px] font-medium text-rose-400 dark:text-rose-300/80 block">Expenses</span>
          </div>
          <span className="text-sm font-bold text-rose-600 dark:text-rose-300 mt-1 block tabular-nums">
            {formatCurrency(totalExpenses)}
          </span>
        </div>

        {/* Income Card */}
        <div className="bg-emerald-50/40 dark:bg-emerald-500/10 rounded-2xl p-3 border border-emerald-100/50 dark:border-emerald-400/20 flex flex-col justify-between">
          <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-300">
            <ArrowUpRight size={12} />
            <span className="text-[11px] font-medium text-emerald-400 dark:text-emerald-300/80 block">Income</span>
          </div>
          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-300 mt-1 block tabular-nums">
            {formatCurrency(totalIncome)}
          </span>
        </div>
      </div>
      
      {/* Small notification when exceeding budget */}
      {remaining < 0 && (
        <div className="mt-4 p-2.5 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 rounded-xl text-center text-xs font-medium border border-rose-100/60 dark:border-rose-400/20 animate-pulse">
          ⚠️ You have exceeded your budget by {formatCurrency(Math.abs(remaining))}!
        </div>
      )}
    </div>
  );
}
