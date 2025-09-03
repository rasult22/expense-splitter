import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { 
  FadeInDown, 
  FadeInUp,
  SlideInLeft,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor
} from 'react-native-reanimated';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Expense, ExpenseCategory } from '@/types';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

const categoryIcons: Record<ExpenseCategory, string> = {
  food: 'fork.knife',
  transport: 'car.fill',
  accommodation: 'house.fill',
  entertainment: 'gamecontroller.fill',
  shopping: 'bag.fill',
  utilities: 'bolt.fill',
  other: 'ellipsis.circle.fill'
};

const categoryColors: Record<ExpenseCategory, string> = {
  food: '#EF4444',
  transport: '#3B82F6',
  accommodation: '#10B981',
  entertainment: '#8B5CF6',
  shopping: '#F59E0B',
  utilities: '#06B6D4',
  other: '#6B7280'
};

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState<Expense[]>([
    {
      id: '1',
      groupId: '1',
      title: 'Dinner at Beachside Restaurant',
      description: 'Amazing seafood dinner',
      amount: 120.50,
      currency: 'USD',
      paidBy: '1',
      splitType: 'equal',
      splits: [
        { userId: '1', amount: 40.17, settled: true },
        { userId: '2', amount: 40.17, settled: false },
        { userId: '3', amount: 40.16, settled: false }
      ],
      category: 'food',
      date: new Date(),
      createdAt: new Date()
    },
    {
      id: '2',
      groupId: '1',
      title: 'Taxi to Airport',
      amount: 45.00,
      currency: 'USD',
      paidBy: '2',
      splitType: 'equal',
      splits: [
        { userId: '1', amount: 15.00, settled: false },
        { userId: '2', amount: 15.00, settled: true },
        { userId: '3', amount: 15.00, settled: false }
      ],
      category: 'transport',
      date: new Date(),
      createdAt: new Date()
    }
  ]);

  const fabScale = useSharedValue(1);
  const fabRotation = useSharedValue(0);

  const fabAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: fabScale.value },
        { rotate: `${fabRotation.value}deg` }
      ]
    };
  });

  const handleAddExpense = () => {
    fabScale.value = withSpring(0.9, {}, () => {
      fabScale.value = withSpring(1);
    });
    fabRotation.value = withSpring(180, {}, () => {
      fabRotation.value = withSpring(0);
    });
    Alert.alert('Add Expense', 'Expense creation form coming soon!');
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <Animated.View 
        entering={FadeInDown.delay(100)}
        className="px-6 py-4 bg-white dark:bg-gray-800 shadow-sm"
      >
        <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Expenses
        </Text>
        <Text className="text-gray-600 dark:text-gray-300">
          Track and split your group expenses
        </Text>
      </Animated.View>

      <ScrollView className="flex-1 px-6 py-4">
        {/* Summary Card */}
        <Animated.View 
          entering={FadeInUp.delay(200)}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 mb-6 shadow-lg"
        >
          <Text className="text-white text-lg font-semibold mb-2">Total Expenses</Text>
          <Text className="text-white text-3xl font-bold mb-1">
            ${expenses.reduce((sum, exp) => sum + exp.amount, 0).toFixed(2)}
          </Text>
          <Text className="text-blue-100">Across all groups</Text>
        </Animated.View>

        {/* Expenses List */}
        <View className="gap-4">
          {expenses.map((expense, index) => {
            const categoryColor = categoryColors[expense.category];
            const categoryIcon = categoryIcons[expense.category];
            
            return (
              <Animated.View
                key={expense.id}
                entering={SlideInLeft.delay(300 + index * 100)}
                className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-lg border border-gray-100 dark:border-gray-700"
              >
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-row items-center flex-1">
                    <View 
                      className="w-12 h-12 rounded-full items-center justify-center mr-4"
                      style={{ backgroundColor: categoryColor + '20' }}
                    >
                      <IconSymbol name={categoryIcon} size={24} color={categoryColor} />
                    </View>
                    
                    <View className="flex-1">
                      <Text className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                        {expense.title}
                      </Text>
                      {expense.description && (
                        <Text className="text-gray-600 dark:text-gray-300 text-sm">
                          {expense.description}
                        </Text>
                      )}
                    </View>
                  </View>
                  
                  <View className="items-end">
                    <Text className="text-xl font-bold text-gray-900 dark:text-white">
                      ${expense.amount.toFixed(2)}
                    </Text>
                    <Text className="text-gray-500 dark:text-gray-400 text-sm capitalize">
                      {expense.splitType} split
                    </Text>
                  </View>
                </View>
                
                <View className="flex-row items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
                  <View className="flex-row items-center">
                    <IconSymbol name="person.circle.fill" size={16} color="#6B7280" />
                    <Text className="text-gray-600 dark:text-gray-300 ml-2 text-sm">
                      Paid by {expense.paidBy === '1' ? 'You' : 'Member'}
                    </Text>
                  </View>
                  
                  <View className="flex-row items-center">
                    <View className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                    <Text className="text-gray-600 dark:text-gray-300 text-sm">
                      {expense.splits.filter(s => s.settled).length}/{expense.splits.length} settled
                    </Text>
                  </View>
                </View>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      <AnimatedTouchableOpacity
        style={fabAnimatedStyle}
        onPress={handleAddExpense}
        className="absolute bottom-6 right-6 w-16 h-16 bg-blue-500 rounded-full items-center justify-center shadow-lg"
      >
        <IconSymbol name="plus" size={28} color="white" />
      </AnimatedTouchableOpacity>
    </SafeAreaView>
  );
}