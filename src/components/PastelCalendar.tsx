import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Info, Plus } from "lucide-react";
import { Transaction } from "../types";

interface PastelCalendarProps {
  transactions: Transaction[];
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
  onQuickAddForDate?: (date: string) => void;
}

export default function PastelCalendar({
  transactions,
  selectedDate,
  onSelectDate,
  onQuickAddForDate,
}: PastelCalendarProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Get name of current month
  const monthName = currentDate.toLocaleString("en-US", { month: "long" });

  // Calculate grid days
  const calendarDays = useMemo(() => {
    // First day of current month
    const firstDay = new Date(year, month, 1);
    // Day of week of first day (0-6)
    const startDayOfWeek = firstDay.getDay();
    // Number of days in current month
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Previous month total days to fill front empty slots
    const prevMonthTotalDays = new Date(year, month, 0).getDate();

    const days: Array<{
      day: number;
      dateStr: string;
      isCurrentMonth: boolean;
      isToday: boolean;
    }> = [];

    const todayStr = new Date().toISOString().split("T")[0];

    // Fill previous month days
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const prevDay = prevMonthTotalDays - i;
      const prevMonthObj = new Date(year, month - 1, prevDay);
      const dateStr = prevMonthObj.toISOString().split("T")[0];
      days.push({
        day: prevDay,
        dateStr,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
      });
    }

    // Fill current month days
    for (let d = 1; d <= totalDays; d++) {
      const currMonthObj = new Date(year, month, d + 1); // offset or directly format
      // Safe local date formatting to avoid timezone offset shifts
      const pad = (n: number) => n.toString().padStart(2, "0");
      const dateStr = `${year}-${pad(month + 1)}-${pad(d)}`;
      days.push({
        day: d,
        dateStr,
        isCurrentMonth: true,
        isToday: dateStr === todayStr,
      });
    }

    // Fill next month days to complete grid (multiples of 7)
    const remaining = 42 - days.length;
    for (let n = 1; n <= remaining; n++) {
      const nextMonthObj = new Date(year, month + 1, n);
      const dateStr = nextMonthObj.toISOString().split("T")[0];
      days.push({
        day: n,
        dateStr,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
      });
    }

    return days;
  }, [year, month]);

  // Aggregate daily transactions
  const dailySummary = useMemo(() => {
    const summary: {
      [date: string]: {
        expenses: number;
        income: number;
        items: Transaction[];
      };
    } = {};

    transactions.forEach((tx) => {
      if (!summary[tx.date]) {
        summary[tx.date] = { expenses: 0, income: 0, items: [] };
      }
      if (tx.type === "expense") {
        summary[tx.date].expenses += tx.amount;
      } else {
        summary[tx.date].income += tx.amount;
      }
      summary[tx.date].items.push(tx);
    });

    return summary;
  }, [transactions]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleResetToToday = () => {
    setCurrentDate(new Date());
    onSelectDate(new Date().toISOString().split("T")[0]);
  };

  return (
    <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col h-full transition-all duration-300 hover:shadow-md">
      {/* Calendar Header controls */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 rounded-xl">
            <CalendarIcon size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 font-display">Ledger Calendar</h3>
            <p className="text-[10px] text-slate-400">Visualize daily spends & income</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handlePrevMonth}
            className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg border border-slate-100 dark:border-slate-800 transition-all cursor-pointer"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            onClick={handleResetToToday}
            className="px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg border border-slate-100 dark:border-slate-800 transition-all cursor-pointer"
          >
            Today
          </button>
          <button
            onClick={handleNextMonth}
            className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg border border-slate-100 dark:border-slate-800 transition-all cursor-pointer"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Month Year Display */}
      <div className="flex items-center justify-between px-1 mb-3">
        <span className="text-sm font-bold text-slate-700 dark:text-slate-200 font-display">
          {monthName} {year}
        </span>
        {selectedDate && (
          <button
            onClick={() => onSelectDate(null)}
            className="text-[10px] font-bold text-indigo-500 dark:text-indigo-300 hover:text-indigo-600 dark:hover:text-indigo-200 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 px-2 py-0.5 rounded-full transition-all cursor-pointer"
          >
            Clear Filter (Selected: {selectedDate})
          </button>
        )}
      </div>

      {/* Grid week header */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((dayName) => (
          <span key={dayName} className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase py-1">
            {dayName}
          </span>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1.5 flex-1">
        {calendarDays.map(({ day, dateStr, isCurrentMonth, isToday }) => {
          const summary = dailySummary[dateStr];
          const hasTransactions = !!summary;
          const isSelected = selectedDate === dateStr;

          // Compute visual indicators for day cells
          const getCellBg = () => {
            if (isSelected) return "bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm ring-2 ring-indigo-100 dark:ring-indigo-500/30";
            if (isToday) return "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-600 font-bold";
            if (!isCurrentMonth) return "bg-slate-50/40 dark:bg-slate-900/30 text-slate-300 dark:text-slate-600";
            return "bg-slate-50/70 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80";
          };

          return (
            <div
              key={dateStr}
              onClick={() => onSelectDate(dateStr)}
              className={`aspect-square rounded-xl p-1 flex flex-col justify-between relative cursor-pointer transition-all duration-150 border border-transparent select-none ${getCellBg()}`}
            >
              {/* Day Number */}
              <span className="text-[11px] font-semibold leading-none tabular-nums">{day}</span>

              {/* Transactions dots or sums */}
              {hasTransactions && (
                <div className="flex flex-col gap-0.5 mt-auto">
                  {summary.income > 0 && (
                    <div className="flex items-center gap-0.5 justify-end">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isSelected ? "bg-white" : "bg-emerald-400"}`} />
                      <span className={`text-[8px] font-bold scale-90 origin-right tabular-nums ${isSelected ? "text-white" : "text-emerald-500 dark:text-emerald-400"}`}>
                        +{Math.round(summary.income)}
                      </span>
                    </div>
                  )}
                  {summary.expenses > 0 && (
                    <div className="flex items-center gap-0.5 justify-end">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isSelected ? "bg-white" : "bg-rose-400"}`} />
                      <span className={`text-[8px] font-bold scale-90 origin-right tabular-nums ${isSelected ? "text-white" : "text-rose-500 dark:text-rose-400"}`}>
                        -{Math.round(summary.expenses)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Quick Add icon hover button */}
              {isCurrentMonth && onQuickAddForDate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickAddForDate(dateStr);
                  }}
                  className="absolute bottom-1 left-1 p-0.5 bg-slate-800 dark:bg-indigo-500 text-white hover:bg-indigo-500 dark:hover:bg-indigo-400 rounded-md opacity-0 hover:opacity-100 group-hover:opacity-100 transition-opacity"
                  title={`Quick add transaction for ${dateStr}`}
                >
                  <Plus size={8} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom mini legend / detail */}
      <div className="mt-4 pt-3.5 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
        <div className="flex gap-2">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Income</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            <span>Expense</span>
          </span>
        </div>
        <div className="flex items-center gap-1 text-slate-400">
          <Info size={11} />
          <span>Click any day to filter ledger logs</span>
        </div>
      </div>
    </div>
  );
}
