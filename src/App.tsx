import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Layers,
  History,
  TrendingUp,
  Download,
  Upload,
  BookOpen,
  Calendar,
  AlertCircle,
  HelpCircle,
  X,
  Repeat,
  Sun,
  Moon,
  FileBarChart2,
} from "lucide-react";
import {
  RecurringTransaction,
  Transaction,
} from "./types";
import BudgetOverview from "./components/BudgetOverview";
import TransactionList from "./components/TransactionList";
import AiInputBar from "./components/AiInputBar";
import ManualEntryForm from "./components/ManualEntryForm";
import PastelCharts from "./components/PastelCharts";
import PastelCalendar from "./components/PastelCalendar";
import RecurringTransactions from "./components/RecurringTransactions";
import MonthlySummaryModal from "./components/MonthlySummaryModal";
import {
  generateDueRecurringTransactions,
  getEffectiveDayForMonth,
  getLocalTodayParts,
} from "./utils/recurring";
import { normalizeTag } from "./utils/tags";

// Default seed transactions
const DEFAULT_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-1",
    amount: 500.00,
    type: "expense",
    category: "Utilities",
    note: "Monthly Rent & Water share",
    date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    tags: ["#home", "#essential"],
  },
  {
    id: "tx-2",
    amount: 84.20,
    type: "expense",
    category: "Food",
    note: "Whole Foods groceries weekly haul",
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    tags: ["#essential"],
  },
  {
    id: "tx-3",
    amount: 15.49,
    type: "expense",
    category: "Entertainment",
    note: "Netflix subscription renew",
    date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    tags: ["#subscription"],
  },
  {
    id: "tx-4",
    amount: 1500.00,
    type: "income",
    category: "Salary",
    note: "Bi-weekly paycheck direct deposit",
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    tags: ["#work"],
  },
  {
    id: "tx-5",
    amount: 25.00,
    type: "expense",
    category: "Transport",
    note: "Metropolitan bus pass refill",
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    tags: ["#work", "#commute"],
  },
  {
    id: "tx-6",
    amount: 12.80,
    type: "expense",
    category: "Food",
    note: "Ramen noodles for quick lunch",
    date: new Date().toISOString().split("T")[0],
    tags: ["#work"],
  },
];

const DEFAULT_RECURRING_RULES = (): RecurringTransaction[] => {
  const { monthKey, dateStr } = getLocalTodayParts();
  return [
    {
      id: "rec-1",
      amount: 500.0,
      type: "expense",
      category: "Utilities",
      note: "Monthly Rent & Water share",
      dayOfMonth: 15,
      active: true,
      lastGeneratedMonth: monthKey,
      createdAt: dateStr,
      tags: ["#home", "#essential"],
    },
    {
      id: "rec-2",
      amount: 15.49,
      type: "expense",
      category: "Entertainment",
      note: "Netflix subscription",
      dayOfMonth: 22,
      active: true,
      lastGeneratedMonth: monthKey,
      createdAt: dateStr,
      tags: ["#subscription"],
    },
  ];
};

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem("pastel_ledger_transactions");
    return saved ? JSON.parse(saved) : DEFAULT_TRANSACTIONS;
  });

  const [recurringRules, setRecurringRules] = useState<RecurringTransaction[]>(() => {
    const saved = localStorage.getItem("pastel_ledger_recurring");
    return saved ? JSON.parse(saved) : DEFAULT_RECURRING_RULES();
  });

  const [monthlyBudget, setMonthlyBudget] = useState<number>(() => {
    const saved = localStorage.getItem("pastel_ledger_budget");
    return saved ? parseFloat(saved) : 1200.00;
  });

  const [activeTab, setActiveTab] = useState<"dashboard" | "recurring" | "calendar" | "history" | "stats">("dashboard");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showImportExport, setShowImportExport] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showMonthlySummary, setShowMonthlySummary] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("pastel_ledger_theme");
    return saved === "dark" ? "dark" : "light";
  });

  // Sync theme to document root & localStorage
  useEffect(() => {
    const isDark = theme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem("pastel_ledger_theme", theme);
  }, [theme]);

  // Sync state to localStorage
  useEffect(() => {
    localStorage.setItem("pastel_ledger_transactions", JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem("pastel_ledger_recurring", JSON.stringify(recurringRules));
  }, [recurringRules]);

  useEffect(() => {
    localStorage.setItem("pastel_ledger_budget", monthlyBudget.toString());
  }, [monthlyBudget]);

  // Automatically generate due recurring transactions for the current month
  useEffect(() => {
    const checkAndGenerate = () => {
      const { newTransactions, updatedRules, changed } =
        generateDueRecurringTransactions(recurringRules, transactions);

      if (changed) {
        if (newTransactions.length > 0) {
          setTransactions((prev) => [...newTransactions, ...prev]);
        }
        setRecurringRules(updatedRules);
      }
    };

    checkAndGenerate();
    const intervalId = window.setInterval(checkAndGenerate, 60_000);
    return () => window.clearInterval(intervalId);
  }, [recurringRules, transactions]);

  // Derived financials
  const { totalIncome, totalExpenses } = useMemo(() => {
    let income = 0;
    let expenses = 0;
    transactions.forEach((tx) => {
      if (tx.type === "income") {
        income += tx.amount;
      } else {
        expenses += tx.amount;
      }
    });
    return { totalIncome: income, totalExpenses: expenses };
  }, [transactions]);

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    [...transactions, ...recurringRules].forEach((item) => {
      (item.tags || []).forEach((rawTag) => {
        const tag = normalizeTag(rawTag);
        if (tag) {
          counts.set(tag, (counts.get(tag) || 0) + 1);
        }
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag);
  }, [transactions, recurringRules]);

  // Handlers
  const handleAddTransaction = (newTx: Omit<Transaction, "id">) => {
    const tx: Transaction = {
      ...newTx,
      id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    };
    setTransactions((prev) => [tx, ...prev]);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  };

  const handleUpdateTransactionTags = (id: string, tags: string[]) => {
    const normalized = Array.from(
      new Set(
        tags
          .map(normalizeTag)
          .filter((tag): tag is string => tag !== null)
      )
    );
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id
          ? { ...tx, tags: normalized.length > 0 ? normalized : undefined }
          : tx
      )
    );
  };

  const handleUpdateBudget = (newBudget: number) => {
    setMonthlyBudget(newBudget);
  };

  // Recurring Transaction Handlers
  const handleAddRecurringRule = (
    ruleInput: Omit<RecurringTransaction, "id" | "createdAt">,
    logCurrentMonthNow: boolean
  ) => {
    const { monthKey, dateStr, daysInMonth } = getLocalTodayParts();
    const ruleId = `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const newRule: RecurringTransaction = {
      ...ruleInput,
      id: ruleId,
      createdAt: dateStr,
      lastGeneratedMonth: logCurrentMonthNow ? monthKey : undefined,
    };

    setRecurringRules((prev) => [newRule, ...prev]);

    if (logCurrentMonthNow) {
      const effectiveDay = getEffectiveDayForMonth(ruleInput.dayOfMonth, daysInMonth);
      const targetDate = `${monthKey}-${effectiveDay.toString().padStart(2, "0")}`;
      setTransactions((prev) => [
        {
          id: `tx-rec-${ruleId}-${monthKey}-${Date.now().toString(36)}`,
          amount: ruleInput.amount,
          type: ruleInput.type,
          category: ruleInput.category,
          note: ruleInput.note,
          date: targetDate,
          recurringId: ruleId,
          tags:
            ruleInput.tags && ruleInput.tags.length > 0
              ? [...ruleInput.tags]
              : undefined,
        },
        ...prev,
      ]);
    }
  };

  const handleUpdateRecurringRule = (updated: RecurringTransaction) => {
    setRecurringRules((prev) =>
      prev.map((rule) => (rule.id === updated.id ? updated : rule))
    );
  };

  const handleToggleRecurringRule = (id: string) => {
    setRecurringRules((prev) =>
      prev.map((rule) =>
        rule.id === id ? { ...rule, active: !rule.active } : rule
      )
    );
  };

  const handleDeleteRecurringRule = (id: string) => {
    setRecurringRules((prev) => prev.filter((rule) => rule.id !== id));
  };

  const handleLogRecurringNow = (id: string) => {
    const targetRule = recurringRules.find((r) => r.id === id);
    if (!targetRule) return;
    const { monthKey, dateStr } = getLocalTodayParts();
    if (targetRule.lastGeneratedMonth === monthKey) return;

    setTransactions((prev) => [
      {
        id: `tx-rec-${targetRule.id}-${monthKey}-${Date.now().toString(36)}`,
        amount: targetRule.amount,
        type: targetRule.type,
        category: targetRule.category,
        note: targetRule.note,
        date: dateStr,
        recurringId: targetRule.id,
        tags:
          targetRule.tags && targetRule.tags.length > 0
            ? [...targetRule.tags]
            : undefined,
      },
      ...prev,
    ]);

    setRecurringRules((prev) =>
      prev.map((rule) =>
        rule.id === id ? { ...rule, lastGeneratedMonth: monthKey } : rule
      )
    );
  };

  // Export data helper
  const handleExport = () => {
    const dataStr = JSON.stringify(
      { transactions, monthlyBudget, recurringRules },
      null,
      2
    );
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);

    const exportFileDefaultName = `ledger-export-${new Date().toISOString().split("T")[0]}.json`;

    const linkElement = document.createElement("a");
    linkElement.setAttribute("href", dataUri);
    linkElement.setAttribute("download", exportFileDefaultName);
    linkElement.click();
  };

  // Import data helper
  const handleImport = () => {
    try {
      setImportError(null);
      const parsed = JSON.parse(importText);
      if (!parsed || !Array.isArray(parsed.transactions)) {
        throw new Error("Invalid ledger file format. Must contain a transactions array.");
      }
      setTransactions(parsed.transactions);
      if (typeof parsed.monthlyBudget === "number") {
        setMonthlyBudget(parsed.monthlyBudget);
      }
      if (Array.isArray(parsed.recurringRules)) {
        setRecurringRules(parsed.recurringRules);
      }
      setShowImportExport(false);
      setImportText("");
    } catch (err: any) {
      setImportError(err.message || "Could not parse JSON. Please verify copy-paste is valid.");
    }
  };

  const currentDateDisplay = useMemo(() => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#FDFEFE] dark:bg-[#0D111C] text-slate-700 dark:text-slate-200 flex flex-col selection:bg-indigo-100 dark:selection:bg-indigo-500/30 selection:text-indigo-900 dark:selection:text-indigo-100 pb-20 md:pb-6 transition-colors duration-200">
      
      {/* Header Bar */}
      <header className="sticky top-0 bg-white/80 dark:bg-[#151B2B]/85 backdrop-blur-md z-40 border-b border-slate-100 dark:border-slate-800/80 px-4 py-3.5 sm:px-6 transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Visual Icon with soft pastel gradient */}
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-100 to-indigo-100 dark:from-sky-500/20 dark:to-indigo-500/20 flex items-center justify-center text-indigo-500 dark:text-indigo-300 shadow-xs border border-indigo-200/20 dark:border-indigo-400/20 shrink-0">
              <BookOpen size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold font-display text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-1.5 truncate">
                <span className="truncate">AI Pastel Bookkeeper</span>
                <span className="text-[9px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 px-1.5 py-0.5 rounded-full border border-indigo-100 dark:border-indigo-400/20 shrink-0">
                  v1.2
                </span>
              </h1>
              <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                <Calendar size={10} />
                {currentDateDisplay}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Theme Toggle Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={theme === "dark"}
              aria-label={
                theme === "dark"
                  ? "Switch to light pastel theme"
                  : "Switch to dark night-mode pastel theme"
              }
              title={theme === "dark" ? "Switch to light mode" : "Switch to night mode"}
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              className="relative inline-flex h-8 w-14 items-center rounded-full border border-slate-200/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 p-1 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 shrink-0"
            >
              <span className="sr-only">Toggle night mode</span>
              <span className="flex w-full items-center justify-between px-1 text-slate-400 dark:text-slate-500">
                <Sun size={12} className={theme === "light" ? "text-amber-500" : "opacity-60"} />
                <Moon size={12} className={theme === "dark" ? "text-indigo-300" : "opacity-60"} />
              </span>
              <span
                className={`pointer-events-none absolute left-1 top-1 h-6 w-6 rounded-full bg-white dark:bg-indigo-500 shadow-sm flex items-center justify-center transition-transform duration-200 ${
                  theme === "dark" ? "translate-x-6" : "translate-x-0"
                }`}
              >
                {theme === "dark" ? (
                  <Moon size={12} className="text-white" />
                ) : (
                  <Sun size={12} className="text-amber-500" />
                )}
              </span>
            </button>

            {/* Monthly Summary Report Button */}
            <button
              type="button"
              onClick={() => setShowMonthlySummary(true)}
              className="px-3 py-2 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-600 dark:text-indigo-300 rounded-xl font-semibold text-xs border border-indigo-100 dark:border-indigo-400/20 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Monthly Summary Report"
            >
              <FileBarChart2 size={14} />
              <span className="hidden sm:inline">Report</span>
            </button>

            {/* Help Button */}
            <button
              onClick={() => setShowHelp(true)}
              className="p-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all border border-slate-100 dark:border-slate-800 cursor-pointer"
              title="How it works"
            >
              <HelpCircle size={16} />
            </button>

            {/* Import/Export Backup Button */}
            <button
              onClick={() => {
                setImportText("");
                setImportError(null);
                setShowImportExport(!showImportExport);
              }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100 rounded-xl font-semibold text-xs border border-slate-100 dark:border-slate-700/80 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Layers size={13} />
              <span className="hidden sm:inline">Backup &amp; Sync</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6">
        
        {/* Desktop View Layout (Unified Single-View Dashboard) */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-6 items-start">
          
          {/* Left Column: Quick Entry & Budget */}
          <div className="lg:col-span-4 space-y-6">
            <BudgetOverview
              totalIncome={totalIncome}
              totalExpenses={totalExpenses}
              monthlyBudget={monthlyBudget}
              onUpdateBudget={handleUpdateBudget}
              onOpenSummary={() => setShowMonthlySummary(true)}
            />
            <AiInputBar
              onAddTransaction={handleAddTransaction}
              availableTags={availableTags}
            />
            <ManualEntryForm
              onAddTransaction={handleAddTransaction}
              availableTags={availableTags}
              transactions={transactions}
            />
          </div>

          {/* Middle Column: Ledger List & Recurring Rules */}
          <div className="lg:col-span-4 space-y-6">
            <TransactionList
              transactions={transactions}
              onDeleteTransaction={handleDeleteTransaction}
              onUpdateTransactionTags={handleUpdateTransactionTags}
              availableTags={availableTags}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
            <RecurringTransactions
              rules={recurringRules}
              onAddRule={handleAddRecurringRule}
              onUpdateRule={handleUpdateRecurringRule}
              onToggleRule={handleToggleRecurringRule}
              onDeleteRule={handleDeleteRecurringRule}
              onLogNow={handleLogRecurringNow}
              availableTags={availableTags}
            />
          </div>

          {/* Right Column: Calendar & Analytics */}
          <div className="lg:col-span-4 space-y-6">
            <PastelCalendar
              transactions={transactions}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
            <PastelCharts transactions={transactions} />
          </div>
        </div>

        {/* Mobile View Layout (Tabbed Responsive Panels) */}
        <div className="lg:hidden">
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <BudgetOverview
                  totalIncome={totalIncome}
                  totalExpenses={totalExpenses}
                  monthlyBudget={monthlyBudget}
                  onUpdateBudget={handleUpdateBudget}
                  onOpenSummary={() => setShowMonthlySummary(true)}
                />
                <AiInputBar
                  onAddTransaction={handleAddTransaction}
                  availableTags={availableTags}
                />
                <ManualEntryForm
                  onAddTransaction={handleAddTransaction}
                  availableTags={availableTags}
                  transactions={transactions}
                />
              </motion.div>
            )}

            {activeTab === "recurring" && (
              <motion.div
                key="recurring-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <RecurringTransactions
                  rules={recurringRules}
                  onAddRule={handleAddRecurringRule}
                  onUpdateRule={handleUpdateRecurringRule}
                  onToggleRule={handleToggleRecurringRule}
                  onDeleteRule={handleDeleteRecurringRule}
                  onLogNow={handleLogRecurringNow}
                  availableTags={availableTags}
                />
              </motion.div>
            )}

            {activeTab === "calendar" && (
              <motion.div
                key="calendar-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <PastelCalendar
                  transactions={transactions}
                  selectedDate={selectedDate}
                  onSelectDate={(date) => {
                    setSelectedDate(date);
                    // Automatically jump to the history tab when a date is selected to view it
                    if (date) {
                      setActiveTab("history");
                    }
                  }}
                />
              </motion.div>
            )}

            {activeTab === "history" && (
              <motion.div
                key="history-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <TransactionList
                  transactions={transactions}
                  onDeleteTransaction={handleDeleteTransaction}
                  onUpdateTransactionTags={handleUpdateTransactionTags}
                  availableTags={availableTags}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                />
              </motion.div>
            )}

            {activeTab === "stats" && (
              <motion.div
                key="stats-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <PastelCharts transactions={transactions} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 lg:hidden bg-white/95 dark:bg-[#151B2B]/95 backdrop-blur-md border-t border-slate-100 dark:border-slate-800/80 py-2.5 px-2 flex justify-around items-center z-40 shadow-lg transition-colors duration-200">
        <button
          onClick={() => setActiveTab("dashboard")}
          className={`flex flex-col items-center gap-1 px-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === "dashboard" ? "text-indigo-500 dark:text-indigo-300 scale-105 font-bold" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <Sparkles size={18} />
          <span className="text-[10px]">Dashboard</span>
        </button>
        <button
          onClick={() => setActiveTab("recurring")}
          className={`flex flex-col items-center gap-1 px-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === "recurring" ? "text-indigo-500 dark:text-indigo-300 scale-105 font-bold" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <Repeat size={18} />
          <span className="text-[10px]">Recurring</span>
        </button>
        <button
          onClick={() => setActiveTab("calendar")}
          className={`flex flex-col items-center gap-1 px-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === "calendar" ? "text-indigo-500 dark:text-indigo-300 scale-105 font-bold" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <Calendar size={18} />
          <span className="text-[10px]">Calendar</span>
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`flex flex-col items-center gap-1 px-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === "history" ? "text-indigo-500 dark:text-indigo-300 scale-105 font-bold" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <History size={18} />
          <span className="text-[10px]">History</span>
        </button>
        <button
          onClick={() => setActiveTab("stats")}
          className={`flex flex-col items-center gap-1 px-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === "stats" ? "text-indigo-500 dark:text-indigo-300 scale-105 font-bold" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <TrendingUp size={18} />
          <span className="text-[10px]">Analytics</span>
        </button>
      </nav>

      {/* Help Instructions Overlay */}
      {showHelp && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 max-w-md w-full shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-4 relative animate-scale-up">
            <button
              onClick={() => setShowHelp(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
            >
              <X size={15} />
            </button>
            <div className="flex items-center gap-2 mb-1">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 rounded-xl">
                <Sparkles size={18} />
              </div>
              <h3 className="text-base font-bold font-display text-slate-800 dark:text-slate-100">Accounting with AI</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Welcome to the <strong>AI Pastel Bookkeeper</strong>! Keeping track of your expenditures has never been easier.
            </p>
            <div className="space-y-3 my-2 text-xs">
              <div className="p-3 bg-indigo-50/50 dark:bg-indigo-500/10 rounded-xl border border-transparent dark:border-indigo-400/15">
                <span className="font-bold text-indigo-600 dark:text-indigo-300 block mb-0.5">🗣️ Natural Language Command</span>
                <span className="text-slate-600 dark:text-slate-300 block">Type or say natural sentences about your spendings and earnings. E.g. <em>&quot;Spent $14 on burger lunch&quot;</em> or <em>&quot;Paid $150 electricity bill yesterday&quot;</em>.</span>
              </div>
              <div className="p-3 bg-emerald-50/50 dark:bg-emerald-500/10 rounded-xl border border-transparent dark:border-emerald-400/15">
                <span className="font-bold text-emerald-600 dark:text-emerald-300 block mb-0.5">⚡ Smart Categorization</span>
                <span className="text-slate-600 dark:text-slate-300 block">Our server-side Gemini AI model parses your input, extracts the exact dollar amount, note description, and selects the matching bookkeeping category automatically.</span>
              </div>
              <div className="p-3 bg-amber-50/50 dark:bg-amber-500/10 rounded-xl border border-transparent dark:border-amber-400/15">
                <span className="font-bold text-amber-600 dark:text-amber-300 block mb-0.5">🛠️ Full Control Preview</span>
                <span className="text-slate-600 dark:text-slate-300 block">AI presents a draft preview of the parsed ledger entry. You can tweak categories, dates, and amounts freely before logging it permanently to your device storage.</span>
              </div>
            </div>
            <button
              onClick={() => setShowHelp(false)}
              className="w-full py-2.5 bg-slate-800 dark:bg-indigo-500 hover:bg-slate-900 dark:hover:bg-indigo-400 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      )}

      {/* Backup and Sync Drawer / Modal */}
      {showImportExport && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 max-w-md w-full shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-4 relative animate-scale-up">
            <button
              onClick={() => setShowImportExport(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
            >
              <X size={15} />
            </button>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Layers size={16} className="text-indigo-500 dark:text-indigo-300" />
              <span>Backup &amp; Sync Ledger</span>
            </h3>
            <p className="text-xs text-slate-400">
              Your bookkeeping data is stored locally. Export it to download a JSON file, or paste a backup string below to restore your logs.
            </p>

            <div className="flex gap-2">
              <button
                onClick={handleExport}
                className="flex-1 py-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Download size={13} />
                <span>Download Backup</span>
              </button>
            </div>

            <div className="relative border-t border-slate-100 dark:border-slate-800 pt-4 mt-1 flex flex-col gap-2">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Paste Backup JSON to Import
              </span>
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='{"transactions": [...], "monthlyBudget": 1200}'
                className="w-full bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-600 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500/40 focus:bg-white dark:focus:bg-slate-900 resize-none"
              />
              {importError && (
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-rose-500 dark:text-rose-400">
                  <AlertCircle size={12} />
                  <span>{importError}</span>
                </div>
              )}
              <button
                onClick={handleImport}
                disabled={!importText.trim()}
                className="w-full py-2 bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-100 dark:disabled:bg-slate-800 text-white disabled:text-slate-400 dark:disabled:text-slate-600 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload size={13} />
                <span>Upload &amp; Sync Ledger</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Summary Report Modal */}
      <MonthlySummaryModal
        isOpen={showMonthlySummary}
        onClose={() => setShowMonthlySummary(false)}
        transactions={transactions}
        monthlyBudget={monthlyBudget}
      />

    </div>
  );
}
