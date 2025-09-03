import { IconSymbol } from '@/components/ui/IconSymbol';
import { useDataService } from '@/hooks/useDataService';
import { Expense, Group } from '@/types';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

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

export default function ExpenseDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { expenses, groups, user, deleteExpense, updateExpense } = useDataService();
  
  const [expense, setExpense] = useState<Expense | null>(null);
  const [group, setGroup] = useState<Group | null>(null);
  
  const deleteScale = useSharedValue(1);

  useEffect(() => {
    if (id && expenses.length > 0) {
      const foundExpense = expenses.find(e => e.id === id);
      setExpense(foundExpense || null);
      
      if (foundExpense && groups.length > 0) {
        const foundGroup = groups.find(g => g.id === foundExpense.groupId);
        setGroup(foundGroup || null);
      }
    }
  }, [id, expenses, groups]);

  const handleDelete = async () => {
    if (!expense) return;
    
    Alert.alert(
      'Delete Expense',
      `Are you sure you want to delete "${expense.title}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteExpense(expense.id);
              Alert.alert('Success', 'Expense deleted successfully');
              router.back();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete expense');
            }
          }
        }
      ]
    );
  };

  const handleEdit = () => {
    router.push(`/expense/edit/${expense.id}`);
  };

  const deleteAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: deleteScale.value }],
    };
  });

  const handleDeletePress = () => {
    deleteScale.value = withSpring(0.95, {}, () => {
      deleteScale.value = withSpring(1);
    });
    handleDelete();
  };

  if (!expense || !group) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-600 dark:text-gray-400">Expense not found</Text>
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

  const paidByUser = group.members.find(m => m.id === expense.paidBy);
  const categoryIcon = categoryIcons[expense.category] || categoryIcons.other;
  const categoryColor = categoryColors[expense.category] || categoryColors.other;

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
            Expense Details
          </Text>
          <View className="flex-row items-center space-x-3">
            <TouchableOpacity onPress={handleEdit}>
              <IconSymbol name="pencil" size={20} color="#3B82F6" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDeletePress}>
              <AnimatedTouchableOpacity style={deleteAnimatedStyle}>
                <IconSymbol name="trash" size={20} color="#EF4444" />
              </AnimatedTouchableOpacity>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Expense Info */}
        <Animated.View 
          entering={FadeInDown.delay(200)}
          className="mx-6 mt-6 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
        >
          <View className="flex-row items-center mb-4">
            <View 
              className="w-12 h-12 rounded-full items-center justify-center mr-4"
              style={{ backgroundColor: categoryColor + '20' }}
            >
              <IconSymbol name={categoryIcon} size={24} color={categoryColor} />
            </View>
            <View className="flex-1">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                {expense.title}
              </Text>
              <Text className="text-gray-600 dark:text-gray-400">
                {group.name}
              </Text>
            </View>
            <Text className="text-2xl font-bold text-green-600 dark:text-green-400">
              {expense.currency} {expense.amount.toFixed(2)}
            </Text>
          </View>

          {expense.description && (
            <View className="mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <Text className="text-gray-700 dark:text-gray-300">
                {expense.description}
              </Text>
            </View>
          )}

          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-gray-600 dark:text-gray-400">Paid by:</Text>
            <Text className="font-medium text-gray-900 dark:text-white">
              {paidByUser?.name || 'Unknown'}
              {expense.paidBy === user?.id && (
                <Text className="text-blue-600 dark:text-blue-400"> (You)</Text>
              )}
            </Text>
          </View>

          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-gray-600 dark:text-gray-400">Split type:</Text>
            <Text className="font-medium text-gray-900 dark:text-white capitalize">
              {expense.splitType === 'equal' ? 'Split Equally' : 
               expense.splitType === 'percentage' ? 'By Percentage' : 'Custom Amounts'}
            </Text>
          </View>

          <View className="flex-row justify-between items-center">
            <Text className="text-gray-600 dark:text-gray-400">Date:</Text>
            <Text className="font-medium text-gray-900 dark:text-white">
              {new Date(expense.date).toLocaleDateString()}
            </Text>
          </View>
        </Animated.View>

        {/* Split Details */}
        <Animated.View 
          entering={FadeInDown.delay(300)}
          className="mx-6 mt-4 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
        >
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Split Details
          </Text>

          {expense.splits.map((split, index) => {
            const member = group.members.find(m => m.id === split.userId);
            if (!member) return null;

            return (
              <Animated.View
                key={split.userId}
                entering={SlideInRight.delay(400 + index * 100)}
                className="flex-row items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
              >
                <View className="flex-row items-center">
                  <View className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full items-center justify-center mr-3">
                    <Text className="text-blue-600 dark:text-blue-400 font-medium text-sm">
                      {member.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text className="text-gray-900 dark:text-white font-medium">
                      {member.name}
                      {split.userId === user?.id && (
                        <Text className="text-blue-600 dark:text-blue-400"> (You)</Text>
                      )}
                    </Text>
                    {split.percentage && (
                      <Text className="text-gray-500 dark:text-gray-400 text-sm">
                        {split.percentage.toFixed(1)}%
                      </Text>
                    )}
                  </View>
                </View>
                
                <View className="items-end">
                  <Text className="font-bold text-gray-900 dark:text-white">
                    {expense.currency} {split.amount.toFixed(2)}
                  </Text>
                  <View className={`px-2 py-1 rounded-full ${
                    split.settled 
                      ? 'bg-green-100 dark:bg-green-900' 
                      : 'bg-yellow-100 dark:bg-yellow-900'
                  }`}>
                    <Text className={`text-xs font-medium ${
                      split.settled 
                        ? 'text-green-800 dark:text-green-200' 
                        : 'text-yellow-800 dark:text-yellow-200'
                    }`}>
                      {split.settled ? 'Settled' : 'Pending'}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            );
          })}
        </Animated.View>

        {/* Settlement Actions */}
        <Animated.View 
          entering={FadeInDown.delay(500)}
          className="mx-6 mt-4 mb-8 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
        >
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Actions
          </Text>
          
          <TouchableOpacity 
            onPress={handleMarkAsSettled}
            className="p-4 bg-green-50 dark:bg-green-900 rounded-xl mb-3"
          >
            <View className="flex-row items-center">
              <IconSymbol name="checkmark.circle.fill" size={20} color="#10B981" />
              <Text className="ml-3 font-medium text-green-700 dark:text-green-300">
                Mark as Settled
              </Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity 
            onPress={() => router.push(`/group/${expense.groupId}`)}
            className="p-4 bg-blue-50 dark:bg-blue-900 rounded-xl"
          >
            <View className="flex-row items-center">
              <IconSymbol name="arrow.right.circle.fill" size={20} color="#3B82F6" />
              <Text className="ml-3 font-medium text-blue-700 dark:text-blue-300">
                View Group Details
              </Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}


const handleMarkAsSettled = async () => {
  if (!expense || !user) return;
  
  Alert.alert(
    'Mark as Settled',
    'Choose how to mark this expense as settled:',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark My Split Only',
        onPress: () => markUserSplitSettled()
      },
      {
        text: 'Mark All Splits',
        onPress: () => markAllSplitsSettled()
      }
    ]
  );
};

const markUserSplitSettled = async () => {
  if (!expense || !user) return;
  
  try {
    const updatedSplits = expense.splits.map(split => 
      split.userId === user.id 
        ? { ...split, settled: true }
        : split
    );
    
    await updateExpense(expense.id, { splits: updatedSplits });
    Alert.alert('Success', 'Your split has been marked as settled!');
  } catch (error) {
    Alert.alert('Error', 'Failed to update settlement status');
  }
};

const markAllSplitsSettled = async () => {
  if (!expense) return;
  
  try {
    const updatedSplits = expense.splits.map(split => ({ 
      ...split, 
      settled: true 
    }));
    
    await updateExpense(expense.id, { splits: updatedSplits });
    Alert.alert('Success', 'All splits have been marked as settled!');
  } catch (error) {
    Alert.alert('Error', 'Failed to update settlement status');
  }
};