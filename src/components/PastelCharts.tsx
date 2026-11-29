import { useMemo } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import { PieChart as PieIcon, TrendingUp, AlertCircle, BarChart2 } from "lucide-react";
import { Transaction, TransactionCategory } from "../types";

// Pastel colors corresponding to our categories
const PASTEL_COLORS: { [key in TransactionCategory]: string } = {
  Food: "#FCD34D",          // Soft Amber
  Transport: "#93C5FD",     // Soft Blue
  Utilities: "#FEF08A",     // Soft Yellow
  Entertainment: "#D8B4FE", // Soft Purple
  Shopping: "#F9A8D4",      // Soft Pink
  Salary: "#6EE7B7",         // Soft Emerald
  Other: "#99F6E4",         // Soft Teal
};

interface PastelChartsProps {
  transactions: Transaction[];
}

export default function PastelCharts({ transactions }: PastelChartsProps) {
  // 1. Data processing for category breakdown (Expenses Only)
  const categoryData = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === "expense");
    const totals: { [key in TransactionCategory]?: number } = {};

    expenses.forEach((t) => {
      totals[t.category] = (totals[t.category] || 0) + t.amount;
    });

    return Object.entries(totals).map(([category, amount]) => ({
      name: category,
      value: Math.round(amount * 100) / 100,
      color: PASTEL_COLORS[category as TransactionCategory] || "#CBD5E1",
    }));
  }, [transactions]);

  // Total expenses for percentage calculations
  const totalExpenseSum = useMemo(() => {
    return categoryData.reduce((acc, curr) => acc + curr.value, 0);
  }, [categoryData]);

  // 2. Data processing for daily trend (Last 10 days with transactions or last 10 calendar days)
  const trendData = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === "expense");
    const dateTotals: { [key: string]: number } = {};

    // Collect all unique dates from the last 14 days
    const dates: string[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      dates.push(dateStr);
      dateTotals[dateStr] = 0;
    }

    // Populate with actual expense data
    expenses.forEach((t) => {
      if (dateTotals[t.date] !== undefined) {
        dateTotals[t.date] += t.amount;
      }
    });

    return dates.map((dateStr) => {
      // Format to MM/DD for visual graph
      const [_, month, day] = dateStr.split("-");
      return {
        rawDate: dateStr,
        date: `${month}/${day}`,
        amount: Math.round(dateTotals[dateStr] * 100) / 100,
      };
    });
  }, [transactions]);

  const hasExpenses = categoryData.length > 0;

  // Custom tooltips for nice formatting
  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const pct = totalExpenseSum > 0 ? ((data.value / totalExpenseSum) * 100).toFixed(1) : 0;
      return (
        <div className="bg-slate-800 text-white text-xs px-3 py-2 rounded-xl shadow-lg border border-slate-700">
          <span className="font-bold block">{data.name}</span>
          <span className="text-slate-300">
            ${data.value.toFixed(2)} ({pct}%)
          </span>
        </div>
      );
    }
    return null;
  };

  const CustomTrendTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800 text-white text-xs px-3 py-2 rounded-xl shadow-lg border border-slate-700">
          <span className="font-medium text-slate-400 block">{data.rawDate}</span>
          <span className="font-bold text-sm block mt-0.5">${data.amount.toFixed(2)}</span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Category Expense Breakdown Chart */}
      <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col h-full transition-colors duration-200">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-pink-50 dark:bg-pink-500/15 text-pink-500 dark:text-pink-300 rounded-xl">
            <PieIcon size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Expense Distributions</h3>
            <p className="text-[11px] text-slate-400">Monthly expenditures categorized</p>
          </div>
        </div>

        {!hasExpenses ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12 text-center bg-slate-50/50 dark:bg-slate-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
            <AlertCircle className="text-slate-300 dark:text-slate-600 mb-2" size={28} />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">No expenses recorded yet</span>
            <span className="text-[10px] text-slate-400 max-w-[200px] mt-0.5">
              Add some expenses using the AI voice or manual inputs to see your breakdown.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
            {/* Pie Chart */}
            <div className="col-span-1 md:col-span-2 h-[180px] flex justify-center items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    stroke="none"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomPieTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* List Legends */}
            <div className="col-span-1 md:col-span-3 space-y-2">
              {categoryData
                .sort((a, b) => b.value - a.value)
                .map((item) => {
                  const percentage = ((item.value / totalExpenseSum) * 100).toFixed(0);
                  return (
                    <div key={item.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-semibold text-slate-600 dark:text-slate-300">{item.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-800 dark:text-slate-100 block tabular-nums">${item.value.toFixed(2)}</span>
                        <span className="text-[10px] text-slate-400 block tabular-nums">{percentage}% of spent</span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* Spending Trend Chart */}
      <div className="bg-white dark:bg-[#151B2B] rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80 transition-colors duration-200">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 rounded-xl">
            <TrendingUp size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Daily Spending Trend</h3>
            <p className="text-[11px] text-slate-400">Expense velocity over the last 14 days</p>
          </div>
        </div>

        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#818CF8" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#818CF8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.18)" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#94A3B8", fontSize: 10, fontWeight: 500 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#94A3B8", fontSize: 10, fontWeight: 500 }}
              />
              <Tooltip content={<CustomTrendTooltip />} />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#818CF8"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorTrend)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
