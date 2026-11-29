export type TransactionCategory =
  | "Food"
  | "Transport"
  | "Utilities"
  | "Entertainment"
  | "Shopping"
  | "Salary"
  | "Other";

export type TransactionType = "expense" | "income";

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  note: string;
  date: string; // YYYY-MM-DD
  recurringId?: string;
  tags?: string[];
}

export interface RecurringTransaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  note: string;
  dayOfMonth: number; // 1-31
  active: boolean;
  lastGeneratedMonth?: string; // YYYY-MM
  createdAt: string; // YYYY-MM-DD
  tags?: string[];
}

export interface Budget {
  monthlyTotal: number;
}
