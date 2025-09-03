import { useState, useEffect, useCallback } from 'react';
import { DataService } from '../services/dataService';
import { User, Group, Expense, Settlement } from '../types';

export const useDataService = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);

  // Initialize data on mount
  useEffect(() => {
    const initializeData = async () => {
      try {
        setIsLoading(true);
        await DataService.initialize();
        await refreshData();
      } catch (error) {
        console.error('Error initializing data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeData();
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const [userData, groupsData, expensesData, settlementsData] = await Promise.all([
        DataService.getCurrentUser(),
        DataService.getGroups(),
        DataService.getExpenses(),
        DataService.getSettlements()
      ]);

      setUser(userData);
      setGroups(groupsData);
      setExpenses(expensesData);
      setSettlements(settlementsData);
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  }, []);

  // Group operations
  const createGroup = useCallback(async (groupData: Omit<Group, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await DataService.createGroup(groupData);
      await refreshData();
    } catch (error) {
      console.error('Error creating group:', error);
      throw error;
    }
  }, [refreshData]);

  const updateGroup = useCallback(async (groupId: string, updates: Partial<Group>) => {
    try {
      await DataService.updateGroup(groupId, updates);
      await refreshData();
    } catch (error) {
      console.error('Error updating group:', error);
      throw error;
    }
  }, [refreshData]);

  const deleteGroup = useCallback(async (groupId: string) => {
    try {
      await DataService.deleteGroup(groupId);
      await refreshData();
    } catch (error) {
      console.error('Error deleting group:', error);
      throw error;
    }
  }, [refreshData]);

  // Expense operations
  const createExpense = useCallback(async (expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await DataService.createExpense(expenseData);
      await refreshData();
    } catch (error) {
      console.error('Error creating expense:', error);
      throw error;
    }
  }, [refreshData]);

  const updateExpense = useCallback(async (expenseId: string, updates: Partial<Expense>) => {
    try {
      await DataService.updateExpense(expenseId, updates);
      await refreshData();
    } catch (error) {
      console.error('Error updating expense:', error);
      throw error;
    }
  }, [refreshData]);

  const deleteExpense = useCallback(async (expenseId: string) => {
    try {
      await DataService.deleteExpense(expenseId);
      await refreshData();
    } catch (error) {
      console.error('Error deleting expense:', error);
      throw error;
    }
  }, [refreshData]);

  // Settlement operations
  const createSettlement = useCallback(async (settlementData: Omit<Settlement, 'id' | 'createdAt'>) => {
    try {
      await DataService.createSettlement(settlementData);
      await refreshData();
    } catch (error) {
      console.error('Error creating settlement:', error);
      throw error;
    }
  }, [refreshData]);

  // Balance calculations
  const calculateBalances = useCallback(async (groupId: string) => {
    try {
      return await DataService.calculateBalances(groupId);
    } catch (error) {
      console.error('Error calculating balances:', error);
      throw error;
    }
  }, []);

  // Data management
  const exportData = useCallback(async () => {
    try {
      return await DataService.exportData();
    } catch (error) {
      console.error('Error exporting data:', error);
      throw error;
    }
  }, []);

  const importData = useCallback(async (jsonData: string) => {
    try {
      await DataService.importData(jsonData);
      await refreshData();
    } catch (error) {
      console.error('Error importing data:', error);
      throw error;
    }
  }, [refreshData]);

  const clearAllData = useCallback(async () => {
    try {
      await DataService.clearAllData();
      await refreshData();
    } catch (error) {
      console.error('Error clearing data:', error);
      throw error;
    }
  }, [refreshData]);

  return {
    // State
    isLoading,
    user,
    groups,
    expenses,
    settlements,
    
    // Actions
    refreshData,
    createGroup,
    updateGroup,
    deleteGroup,
    createExpense,
    updateExpense,
    deleteExpense,
    createSettlement,
    calculateBalances,
    exportData,
    importData,
    clearAllData
  };
};