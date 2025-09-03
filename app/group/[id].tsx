import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Alert, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { 
  FadeInDown, 
  FadeInUp,
  SlideInRight,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor
} from 'react-native-reanimated';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useDataService } from '@/hooks/useDataService';
import { Group, Expense, User } from '@/types';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

const categoryIcons: Record<string, string> = {
  food: 'fork.knife',
  transport: 'car.fill',
  accommodation: 'house.fill',
  entertainment: 'gamecontroller.fill',
  shopping: 'bag.fill',
  utilities: 'bolt.fill',
  other: 'ellipsis.circle.fill'
};

const categoryColors: Record<string, string> = {
  food: '#EF4444',
  transport: '#3B82F6',
  accommodation: '#10B981',
  entertainment: '#8B5CF6',
  shopping: '#F59E0B',
  utilities: '#06B6D4',
  other: '#6B7280'
};

export default function GroupDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { groups, expenses, user, isLoading, deleteGroup } = useDataService();
  
  const [group, setGroup] = useState<Group | null>(null);
  const [groupExpenses, setGroupExpenses] = useState<Expense[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  const deleteScale = useSharedValue(1);
  const addScale = useSharedValue(1);

  useEffect(() => {
    if (id && groups.length > 0) {
      const foundGroup = groups.find(g => g.id === id);
      setGroup(foundGroup || null);
      
      if (foundGroup) {
        const filteredExpenses = expenses.filter(e => e.groupId === id);
        setGroupExpenses(filteredExpenses);
      }
    }
  }, [id, groups, expenses]);

  const handleDeleteGroup = async () => {
    if (!group) return;
    
    try {
      await deleteGroup(group.id);
      Alert.alert('Success', 'Group deleted successfully');
      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to delete group');
    }
  };

  const handleAddExpense = () => {
    router.push(`/expense/create?groupId=${id}`);
  };

  const handleExpensePress = (expenseId: string) => {
    router.push(`/expense/${expenseId}`);
  };

  const deleteAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: deleteScale.value }],
    };
  });

  const addAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: addScale.value }],
    };
  });

  const handleDeletePress = () => {
    deleteScale.value = withSpring(0.95, {}, () => {
      deleteScale.value = withSpring(1);
    });
    setShowDeleteModal(true);
  };

  const handleAddPress = () => {
    addScale.value = withSpring(0.95, {}, () => {
      addScale.value = withSpring(1);
    });
    handleAddExpense();
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-600 dark:text-gray-400">Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!group) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-600 dark:text-gray-400">Group not found</Text>
          <TouchableOpacity 
            onPress={() => router.back()}
            className="mt-4 px-6 py-2 bg-blue-500 rounded-lg"
          >
            <Text className="text-white font-medium">Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const totalExpenses = groupExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const userExpenses = groupExpenses.filter(e => e.paidBy === user?.id);
  const userTotal = userExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <Animated.View 
        entering={FadeInUp.delay(100)}
        className="px-6 py-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700"
      >
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={24} color="#3B82F6" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            {group.name}
          </Text>
          <TouchableOpacity onPress={handleDeletePress}>
            <AnimatedTouchableOpacity style={deleteAnimatedStyle}>
              <IconSymbol name="trash" size={20} color="#EF4444" />
            </AnimatedTouchableOpacity>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Group Info */}
        <Animated.View 
          entering={FadeInDown.delay(200)}
          className="mx-6 mt-6 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
        >
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Group Information
          </Text>
          {group.description && (
            <Text className="text-gray-600 dark:text-gray-400 mb-4">
              {group.description}
            </Text>
          )}
          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-gray-600 dark:text-gray-400">Members:</Text>
            <Text className="font-medium text-gray-900 dark:text-white">
              {group.members.length}
            </Text>
          </View>
          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-gray-600 dark:text-gray-400">Currency:</Text>
            <Text className="font-medium text-gray-900 dark:text-white">
              {group.currency}
            </Text>
          </View>
          <View className="flex-row justify-between items-center">
            <Text className="text-gray-600 dark:text-gray-400">Total Expenses:</Text>
            <Text className="font-bold text-green-600 dark:text-green-400">
              {group.currency} {totalExpenses.toFixed(2)}
            </Text>
          </View>
        </Animated.View>

        {/* Members */}
        <Animated.View 
          entering={FadeInDown.delay(300)}
          className="mx-6 mt-4 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
        >
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Members
          </Text>
          {group.members.map((member, index) => (
            <View key={member.id} className="flex-row items-center justify-between py-2">
              <View className="flex-row items-center">
                <View className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full items-center justify-center mr-3">
                  <Text className="text-blue-600 dark:text-blue-400 font-medium">
                    {member.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text className="text-gray-900 dark:text-white font-medium">
                  {member.name}
                  {member.id === user?.id && (
                    <Text className="text-blue-600 dark:text-blue-400"> (You)</Text>
                  )}
                </Text>
              </View>
              {member.id === group.createdBy && (
                <View className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900 rounded">
                  <Text className="text-yellow-800 dark:text-yellow-200 text-xs font-medium">
                    Admin
                  </Text>
                </View>
              )}
            </View>
          ))}
        </Animated.View>

        {/* Expenses */}
        <Animated.View 
          entering={FadeInDown.delay(400)}
          className="mx-6 mt-4 mb-6"
        >
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Recent Expenses
            </Text>
            <AnimatedTouchableOpacity 
              style={addAnimatedStyle}
              onPress={handleAddPress}
              className="px-4 py-2 bg-blue-500 rounded-lg"
            >
              <Text className="text-white font-medium">Add Expense</Text>
            </AnimatedTouchableOpacity>
          </View>

          {groupExpenses.length === 0 ? (
            <View className="p-8 bg-white dark:bg-gray-800 rounded-2xl shadow-sm items-center">
              <IconSymbol name="creditcard" size={48} color="#9CA3AF" />
              <Text className="text-gray-500 dark:text-gray-400 mt-4 text-center">
                No expenses yet.\nAdd your first expense to get started!
              </Text>
            </View>
          ) : (
            groupExpenses.slice(0, 5).map((expense, index) => (
              <Animated.View
                key={expense.id}
                entering={SlideInRight.delay(500 + index * 100)}
                className="mb-3"
              >
                <TouchableOpacity
                  onPress={() => handleExpensePress(expense.id)}
                  className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1">
                      <View 
                        className="w-10 h-10 rounded-full items-center justify-center mr-3"
                        style={{ backgroundColor: categoryColors[expense.category] + '20' }}
                      >
                        <IconSymbol 
                          name={categoryIcons[expense.category]} 
                          size={20} 
                          color={categoryColors[expense.category]} 
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="font-medium text-gray-900 dark:text-white">
                          {expense.title}
                        </Text>
                        <Text className="text-sm text-gray-500 dark:text-gray-400">
                          Paid by {group.members.find(m => m.id === expense.paidBy)?.name || 'Unknown'}
                        </Text>
                      </View>
                    </View>
                    <Text className="font-bold text-gray-900 dark:text-white">
                      {expense.currency} {expense.amount.toFixed(2)}
                    </Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ))
          )}

          {groupExpenses.length > 5 && (
            <TouchableOpacity 
              onPress={() => router.push('/expenses')}
              className="mt-2 p-3 bg-gray-100 dark:bg-gray-700 rounded-lg items-center"
            >
              <Text className="text-gray-600 dark:text-gray-400 font-medium">
                View All {groupExpenses.length} Expenses
              </Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center px-6">
          <Animated.View 
            entering={FadeInDown}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm"
          >
            <Text className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              Delete Group
            </Text>
            <Text className="text-gray-600 dark:text-gray-400 mb-6">
              Are you sure you want to delete "{group.name}"? This will also delete all expenses in this group. This action cannot be undone.
            </Text>
            <View className="flex-row space-x-3">
              <TouchableOpacity
                onPress={() => setShowDeleteModal(false)}
                className="flex-1 py-3 bg-gray-200 dark:bg-gray-700 rounded-lg"
              >
                <Text className="text-center font-medium text-gray-700 dark:text-gray-300">
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDeleteGroup}
                className="flex-1 py-3 bg-red-500 rounded-lg"
              >
                <Text className="text-center font-medium text-white">
                  Delete
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}