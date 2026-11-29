import { RecurringTransaction, Transaction } from "../types";

const pad2 = (n: number) => n.toString().padStart(2, "0");

export function getLocalTodayParts(now = new Date()) {
  const year = now.getFullYear();
  const monthIndex = now.getMonth(); // 0-11
  const month = monthIndex + 1; // 1-12
  const day = now.getDate();
  const monthKey = `${year}-${pad2(month)}`;
  const dateStr = `${monthKey}-${pad2(day)}`;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const monthShort = now.toLocaleDateString("en-US", { month: "short" });

  return { year, month, day, monthKey, dateStr, daysInMonth, monthShort };
}

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function getEffectiveDayForMonth(dayOfMonth: number, daysInMonth: number): number {
  return Math.min(Math.max(1, Math.floor(dayOfMonth)), daysInMonth);
}

export function generateDueRecurringTransactions(
  rules: RecurringTransaction[],
  existingTransactions: Transaction[],
  now = new Date()
): {
  newTransactions: Transaction[];
  updatedRules: RecurringTransaction[];
  changed: boolean;
} {
  const { day, monthKey, daysInMonth } = getLocalTodayParts(now);
  const newTransactions: Transaction[] = [];
  let changed = false;

  const updatedRules = rules.map((rule) => {
    if (!rule.active) return rule;
    if (rule.lastGeneratedMonth === monthKey) return rule;

    const effectiveDay = getEffectiveDayForMonth(rule.dayOfMonth, daysInMonth);
    if (day < effectiveDay) return rule;

    const targetDate = `${monthKey}-${pad2(effectiveDay)}`;
    const alreadyExists = existingTransactions.some(
      (tx) => tx.recurringId === rule.id && tx.date.startsWith(monthKey)
    );

    if (!alreadyExists) {
      newTransactions.push({
        id: `tx-rec-${rule.id}-${monthKey}-${Date.now().toString(36)}`,
        amount: rule.amount,
        type: rule.type,
        category: rule.category,
        note: rule.note,
        date: targetDate,
        recurringId: rule.id,
        tags: rule.tags && rule.tags.length > 0 ? [...rule.tags] : undefined,
      });
    }

    changed = true;
    return {
      ...rule,
      lastGeneratedMonth: monthKey,
    };
  });

  return { newTransactions, updatedRules, changed };
}
