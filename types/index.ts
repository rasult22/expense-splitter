export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  createdAt: Date;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  members: User[];
  createdBy: string;
  createdAt: Date;
  currency: string;
  isActive: boolean;
}

export interface Expense {
  id: string;
  groupId: string;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  paidBy: string; // User ID
  splitType: 'equal' | 'percentage' | 'custom';
  splits: ExpenseSplit[];
  category: ExpenseCategory;
  date: Date;
  receipt?: string; // Image URL
  createdAt: Date;
}

export interface ExpenseSplit {
  userId: string;
  amount: number;
  percentage?: number;
  settled: boolean;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  currency: string;
  settledAt: Date;
  method: 'cash' | 'bank_transfer' | 'venmo' | 'paypal' | 'other';
}

export type ExpenseCategory = 
  | 'food' | 'transport' | 'accommodation' | 'entertainment' 
  | 'shopping' | 'utilities' | 'other';