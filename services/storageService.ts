import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Group, Expense, Settlement } from '../types';

const STORAGE_KEYS = {
  USER: 'expense_splitter_user',
  GROUPS: 'expense_splitter_groups',
  EXPENSES: 'expense_splitter_expenses',
  SETTLEMENTS: 'expense_splitter_settlements',
  APP_DATA: 'expense_splitter_app_data'
};

export class StorageService {
  // Generic storage methods
  static async setItem<T>(key: string, value: T): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (error) {
      console.error(`Error storing ${key}:`, error);
      throw error;
    }
  }

  static async getItem<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      console.error(`Error retrieving ${key}:`, error);
      return null;
    }
  }

  static async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing ${key}:`, error);
      throw error;
    }
  }

  static async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('Error clearing storage:', error);
      throw error;
    }
  }

  // User data methods
  static async saveUser(user: User): Promise<void> {
    await this.setItem(STORAGE_KEYS.USER, user);
  }

  static async getUser(): Promise<User | null> {
    return await this.getItem<User>(STORAGE_KEYS.USER);
  }

  // Groups data methods
  static async saveGroups(groups: Group[]): Promise<void> {
    await this.setItem(STORAGE_KEYS.GROUPS, groups);
  }

  static async getGroups(): Promise<Group[]> {
    const groups = await this.getItem<Group[]>(STORAGE_KEYS.GROUPS);
    return groups || [];
  }

  static async addGroup(group: Group): Promise<void> {
    const groups = await this.getGroups();
    groups.push(group);
    await this.saveGroups(groups);
  }

  static async updateGroup(groupId: string, updatedGroup: Partial<Group>): Promise<void> {
    const groups = await this.getGroups();
    const index = groups.findIndex(g => g.id === groupId);
    if (index !== -1) {
      groups[index] = { ...groups[index], ...updatedGroup };
      await this.saveGroups(groups);
    }
  }

  static async deleteGroup(groupId: string): Promise<void> {
    const groups = await this.getGroups();
    const filteredGroups = groups.filter(g => g.id !== groupId);
    await this.saveGroups(filteredGroups);
  }

  // Expenses data methods
  static async saveExpenses(expenses: Expense[]): Promise<void> {
    await this.setItem(STORAGE_KEYS.EXPENSES, expenses);
  }

  static async getExpenses(): Promise<Expense[]> {
    const expenses = await this.getItem<Expense[]>(STORAGE_KEYS.EXPENSES);
    return expenses || [];
  }

  static async addExpense(expense: Expense): Promise<void> {
    const expenses = await this.getExpenses();
    expenses.push(expense);
    await this.saveExpenses(expenses);
  }

  static async updateExpense(expenseId: string, updatedExpense: Partial<Expense>): Promise<void> {
    const expenses = await this.getExpenses();
    const index = expenses.findIndex(e => e.id === expenseId);
    if (index !== -1) {
      expenses[index] = { ...expenses[index], ...updatedExpense };
      await this.saveExpenses(expenses);
    }
  }

  static async deleteExpense(expenseId: string): Promise<void> {
    const expenses = await this.getExpenses();
    const filteredExpenses = expenses.filter(e => e.id !== expenseId);
    await this.saveExpenses(filteredExpenses);
  }

  // Settlements data methods
  static async saveSettlements(settlements: Settlement[]): Promise<void> {
    await this.setItem(STORAGE_KEYS.SETTLEMENTS, settlements);
  }

  static async getSettlements(): Promise<Settlement[]> {
    const settlements = await this.getItem<Settlement[]>(STORAGE_KEYS.SETTLEMENTS);
    return settlements || [];
  }

  static async addSettlement(settlement: Settlement): Promise<void> {
    const settlements = await this.getSettlements();
    settlements.push(settlement);
    await this.saveSettlements(settlements);
  }

  static async updateSettlement(settlementId: string, updatedSettlement: Partial<Settlement>): Promise<void> {
    const settlements = await this.getSettlements();
    const index = settlements.findIndex(s => s.id === settlementId);
    if (index !== -1) {
      settlements[index] = { ...settlements[index], ...updatedSettlement };
      await this.saveSettlements(settlements);
    }
  }

  // App data methods (for settings, preferences, etc.)
  static async saveAppData(data: any): Promise<void> {
    await this.setItem(STORAGE_KEYS.APP_DATA, data);
  }

  static async getAppData(): Promise<any> {
    return await this.getItem(STORAGE_KEYS.APP_DATA);
  }

  // Bulk operations
  static async exportAllData(): Promise<{
    user: User | null;
    groups: Group[];
    expenses: Expense[];
    settlements: Settlement[];
    appData: any;
  }> {
    const [user, groups, expenses, settlements, appData] = await Promise.all([
      this.getUser(),
      this.getGroups(),
      this.getExpenses(),
      this.getSettlements(),
      this.getAppData()
    ]);

    return { user, groups, expenses, settlements, appData };
  }

  static async importAllData(data: {
    user?: User;
    groups?: Group[];
    expenses?: Expense[];
    settlements?: Settlement[];
    appData?: any;
  }): Promise<void> {
    const promises = [];
    
    if (data.user) promises.push(this.saveUser(data.user));
    if (data.groups) promises.push(this.saveGroups(data.groups));
    if (data.expenses) promises.push(this.saveExpenses(data.expenses));
    if (data.settlements) promises.push(this.saveSettlements(data.settlements));
    if (data.appData) promises.push(this.saveAppData(data.appData));

    await Promise.all(promises);
  }

  // Initialize with mock data if storage is empty
  static async initializeWithMockData(): Promise<void> {
    const [user, groups, expenses] = await Promise.all([
      this.getUser(),
      this.getGroups(),
      this.getExpenses()
    ]);

    // Only initialize if storage is empty
    if (!user && groups.length === 0 && expenses.length === 0) {
      const mockUser: User = {
        id: 'user-1',
        name: 'John Doe',
        email: 'john.doe@example.com',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
        currency: 'USD'
      };

      const mockGroups: Group[] = [
        {
          id: 'group-1',
          name: 'Weekend Trip',
          description: 'Our amazing weekend getaway',
          members: [
            { id: 'user-1', name: 'John Doe', email: 'john.doe@example.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John' },
            { id: 'user-2', name: 'Jane Smith', email: 'jane.smith@example.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane' },
            { id: 'user-3', name: 'Mike Johnson', email: 'mike.johnson@example.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike' }
          ],
          currency: 'USD',
          createdAt: new Date('2024-01-15'),
          updatedAt: new Date('2024-01-20'),
          createdBy: 'user-1'
        },
        {
          id: 'group-2',
          name: 'Roommates',
          description: 'Shared apartment expenses',
          members: [
            { id: 'user-1', name: 'John Doe', email: 'john.doe@example.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John' },
            { id: 'user-4', name: 'Sarah Wilson', email: 'sarah.wilson@example.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah' },
            { id: 'user-5', name: 'Alex Chen', email: 'alex.chen@example.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex' },
            { id: 'user-6', name: 'Emma Davis', email: 'emma.davis@example.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emma' }
          ],
          currency: 'USD',
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-25'),
          createdBy: 'user-1'
        }
      ];

      const mockExpenses: Expense[] = [
        {
          id: 'expense-1',
          groupId: 'group-1',
          description: 'Hotel booking',
          amount: 240.00,
          currency: 'USD',
          paidBy: 'user-1',
          category: 'accommodation',
          date: new Date('2024-01-16'),
          createdAt: new Date('2024-01-16'),
          updatedAt: new Date('2024-01-16'),
          splits: [
            { userId: 'user-1', amount: 80.00, percentage: 33.33 },
            { userId: 'user-2', amount: 80.00, percentage: 33.33 },
            { userId: 'user-3', amount: 80.00, percentage: 33.34 }
          ]
        },
        {
          id: 'expense-2',
          groupId: 'group-1',
          description: 'Dinner at restaurant',
          amount: 120.00,
          currency: 'USD',
          paidBy: 'user-2',
          category: 'food',
          date: new Date('2024-01-17'),
          createdAt: new Date('2024-01-17'),
          updatedAt: new Date('2024-01-17'),
          splits: [
            { userId: 'user-1', amount: 40.00, percentage: 33.33 },
            { userId: 'user-2', amount: 40.00, percentage: 33.33 },
            { userId: 'user-3', amount: 40.00, percentage: 33.34 }
          ]
        },
        {
          id: 'expense-3',
          groupId: 'group-2',
          title: 'Electricity Bill',
          description: 'Monthly electricity bill',
          amount: 120.00,
          currency: 'USD',
          paidBy: 'user-1',
          category: 'utilities',
          splitType: 'equal',
          date: new Date('2024-01-20'),
          createdAt: new Date('2024-01-20'),
          updatedAt: new Date('2024-01-20'),
          splits: [
            { userId: 'user-1', amount: 30.00, percentage: 25, settled: false },
            { userId: 'user-4', amount: 30.00, percentage: 25, settled: false },
            { userId: 'user-5', amount: 30.00, percentage: 25, settled: false },
            { userId: 'user-6', amount: 30.00, percentage: 25, settled: false }
          ]
        },
        {
          id: 'expense-4',
          groupId: 'group-2',
          title: 'Groceries',
          description: 'Weekly grocery shopping',
          amount: 80.00,
          currency: 'USD',
          paidBy: 'user-4',
          category: 'food',
          splitType: 'equal',
          date: new Date('2024-01-22'),
          createdAt: new Date('2024-01-22'),
          updatedAt: new Date('2024-01-22'),
          splits: [
            { userId: 'user-1', amount: 20.00, percentage: 25, settled: false },
            { userId: 'user-4', amount: 20.00, percentage: 25, settled: false },
            { userId: 'user-5', amount: 20.00, percentage: 25, settled: false },
            { userId: 'user-6', amount: 20.00, percentage: 25, settled: false }
          ]
        },
        {
          id: 'expense-5',
          groupId: 'group-2',
          title: 'Internet Bill',
          description: 'Monthly internet subscription',
          amount: 60.00,
          currency: 'USD',
          paidBy: 'user-5',
          category: 'utilities',
          splitType: 'equal',
          date: new Date('2024-01-25'),
          createdAt: new Date('2024-01-25'),
          updatedAt: new Date('2024-01-25'),
          splits: [
            { userId: 'user-1', amount: 15.00, percentage: 25, settled: false },
            { userId: 'user-4', amount: 15.00, percentage: 25, settled: false },
            { userId: 'user-5', amount: 15.00, percentage: 25, settled: false },
            { userId: 'user-6', amount: 15.00, percentage: 25, settled: false }
          ]
        }
      ];

      await Promise.all([
        this.saveUser(mockUser),
        this.saveGroups(mockGroups),
        this.saveExpenses(mockExpenses)
      ]);
    }
  }
}