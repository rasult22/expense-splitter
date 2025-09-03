import { StorageService } from './storageService';
import { User, Group, Expense, Settlement, ExpenseSplit } from '../types';

export class DataService {
  // Initialize the app with data from storage or mock data
  static async initialize(): Promise<void> {
    await StorageService.initializeWithMockData();
  }

  // User methods
  static async getCurrentUser(): Promise<User | null> {
    return await StorageService.getUser();
  }

  static async updateUser(user: User): Promise<void> {
    await StorageService.saveUser(user);
  }

  // Group methods
  static async getGroups(): Promise<Group[]> {
    return await StorageService.getGroups();
  }

  static async getGroup(groupId: string): Promise<Group | null> {
    const groups = await StorageService.getGroups();
    return groups.find(g => g.id === groupId) || null;
  }

  static async createGroup(groupData: Omit<Group, 'id' | 'createdAt' | 'updatedAt'>): Promise<Group> {
    const newGroup: Group = {
      ...groupData,
      id: `group-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await StorageService.addGroup(newGroup);
    return newGroup;
  }

  static async updateGroup(groupId: string, updates: Partial<Group>): Promise<void> {
    await StorageService.updateGroup(groupId, { ...updates, updatedAt: new Date() });
  }

  static async deleteGroup(groupId: string): Promise<void> {
    // Also delete related expenses
    const expenses = await StorageService.getExpenses();
    const groupExpenses = expenses.filter(e => e.groupId === groupId);
    
    for (const expense of groupExpenses) {
      await StorageService.deleteExpense(expense.id);
    }
    
    await StorageService.deleteGroup(groupId);
  }

  // Expense methods
  static async getExpenses(groupId?: string): Promise<Expense[]> {
    const expenses = await StorageService.getExpenses();
    return groupId ? expenses.filter(e => e.groupId === groupId) : expenses;
  }

  static async getExpense(expenseId: string): Promise<Expense | null> {
    const expenses = await StorageService.getExpenses();
    return expenses.find(e => e.id === expenseId) || null;
  }

  static async createExpense(expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>): Promise<Expense> {
    const newExpense: Expense = {
      ...expenseData,
      id: `expense-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await StorageService.addExpense(newExpense);
    return newExpense;
  }

  static async updateExpense(expenseId: string, updates: Partial<Expense>): Promise<void> {
    await StorageService.updateExpense(expenseId, { ...updates, updatedAt: new Date() });
  }

  static async deleteExpense(expenseId: string): Promise<void> {
    await StorageService.deleteExpense(expenseId);
  }

  // Settlement methods
  static async getSettlements(groupId?: string): Promise<Settlement[]> {
    const settlements = await StorageService.getSettlements();
    return groupId ? settlements.filter(s => s.groupId === groupId) : settlements;
  }

  static async createSettlement(settlementData: Omit<Settlement, 'id' | 'createdAt'>): Promise<Settlement> {
    const newSettlement: Settlement = {
      ...settlementData,
      id: `settlement-${Date.now()}`,
      createdAt: new Date()
    };
    
    await StorageService.addSettlement(newSettlement);
    return newSettlement;
  }

  static async updateSettlement(settlementId: string, updates: Partial<Settlement>): Promise<void> {
    await StorageService.updateSettlement(settlementId, updates);
  }

  // Balance calculation methods
  static async calculateBalances(groupId: string): Promise<{
    balances: { [userId: string]: number };
    settlements: { from: string; to: string; amount: number }[];
  }> {
    const expenses = await this.getExpenses(groupId);
    const group = await this.getGroup(groupId);
    
    if (!group) {
      throw new Error('Group not found');
    }

    // Calculate net balances for each user
    const balances: { [userId: string]: number } = {};
    
    // Initialize balances
    group.members.forEach(member => {
      balances[member.id] = 0;
    });

    // Calculate balances from expenses
    expenses.forEach(expense => {
      // Person who paid gets credited
      balances[expense.paidBy] += expense.amount;
      
      // Each person in the split gets debited
      expense.splits.forEach(split => {
        balances[split.userId] -= split.amount;
      });
    });

    // Calculate optimal settlements using a simplified algorithm
    const settlements: { from: string; to: string; amount: number }[] = [];
    const creditors: { userId: string; amount: number }[] = [];
    const debtors: { userId: string; amount: number }[] = [];

    // Separate creditors and debtors
    Object.entries(balances).forEach(([userId, balance]) => {
      if (balance > 0.01) {
        creditors.push({ userId, amount: balance });
      } else if (balance < -0.01) {
        debtors.push({ userId, amount: -balance });
      }
    });

    // Create settlements
    let i = 0, j = 0;
    while (i < creditors.length && j < debtors.length) {
      const creditor = creditors[i];
      const debtor = debtors[j];
      const amount = Math.min(creditor.amount, debtor.amount);

      if (amount > 0.01) {
        settlements.push({
          from: debtor.userId,
          to: creditor.userId,
          amount: Math.round(amount * 100) / 100
        });
      }

      creditor.amount -= amount;
      debtor.amount -= amount;

      if (creditor.amount < 0.01) i++;
      if (debtor.amount < 0.01) j++;
    }

    return { balances, settlements };
  }

  // Utility methods
  static async exportData(): Promise<string> {
    const data = await StorageService.exportAllData();
    return JSON.stringify(data, null, 2);
  }

  static async importData(jsonData: string): Promise<void> {
    try {
      const data = JSON.parse(jsonData);
      await StorageService.importAllData(data);
    } catch (error) {
      throw new Error('Invalid data format');
    }
  }

  static async clearAllData(): Promise<void> {
    await StorageService.clear();
  }
}