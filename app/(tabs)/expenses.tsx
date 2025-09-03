import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { 
  FadeInDown, 
  FadeInUp,
  SlideInLeft,
  SlideInRight,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor
} from 'react-native-reanimated';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useDataService } from '@/hooks/useDataService';
import { Expense, ExpenseCategory, Group } from '@/types';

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
  const router = useRouter();
  const { expenses, groups, user, isLoading } = useDataService();
  
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [showGroupFilter, setShowGroupFilter] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const fabScale = useSharedValue(1);
  const fabRotation = useSharedValue(0);

  // Filter expenses based on selected group and search query
  const filteredExpenses = expenses.filter(expense => {
    const matchesGroup = !selectedGroupId || expense.groupId === selectedGroupId;
    const matchesSearch = !searchQuery || 
      expense.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      expense.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesGroup && matchesSearch;
  });

  const selectedGroup = selectedGroupId ? groups.find(g => g.id === selectedGroupId) : null;
  const totalAmount = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);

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
    
    if (selectedGroupId) {
      router.push(`/expense/create?groupId=${selectedGroupId}`);
    } else {
      Alert.alert(
        'Select Group',
        'Please select a group first to add an expense.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Select Group', onPress: () => setShowGroupFilter(true) }
        ]
      );
    }
  };

  const handleExpensePress = (expenseId: string) => {
    router.push(`/expense/${expenseId}`);
  };

  const getPayerName = (expense: Expense) => {
    if (expense.paidBy === user?.id) return 'You';
    const group = groups.find(g => g.id === expense.groupId);
    const payer = group?.members.find(m => m.id === expense.paidBy);
    return payer?.name || 'Unknown';
  };

  const getGroupName = (groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    return group?.name || 'Unknown Group';
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-600 dark:text-gray-400">Loading expenses...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <Animated.View 
        entering={FadeInDown.delay(100)}
        className="px-6 py-4 bg-white dark:bg-gray-800 shadow-sm"
      >
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-3xl font-bold text-gray-900 dark:text-white">
            Expenses
          </Text>
          <TouchableOpacity
            onPress={() => setShowGroupFilter(true)}
            className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg"
          >
            <IconSymbol name="line.3.horizontal.decrease.circle" size={20} color="#3B82F6" />
          </TouchableOpacity>
        </View>
        
        <View className="flex-row items-center justify-between">
          <Text className="text-gray-600 dark:text-gray-300">
            {selectedGroup ? `From ${selectedGroup.name}` : 'All groups'}
          </Text>
          {selectedGroupId && (
            <TouchableOpacity
              onPress={() => setSelectedGroupId(null)}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded-full"
            >
              <Text className="text-gray-600 dark:text-gray-400 text-sm">Clear filter</Text>
            </TouchableOpacity>
          )}
        </View>
        
        {/* Search Bar */}
        <View className="mt-3">
          <View className="flex-row items-center bg-gray-100 dark:bg-gray-700 rounded-xl px-4 py-3">
            <IconSymbol name="magnifyingglass" size={16} color="#9CA3AF" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search expenses..."
              className="flex-1 ml-3 text-gray-900 dark:text-white"
              placeholderTextColor="#9CA3AF"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <IconSymbol name="xmark.circle.fill" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Animated.View>

      <ScrollView className="flex-1 px-6 py-4">
        {/* Summary Card */}
        <Animated.View 
          entering={FadeInUp.delay(200)}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 mb-6 shadow-lg"
        >
          <Text className="text-white text-lg font-semibold mb-2">
            {selectedGroup ? `${selectedGroup.name} Expenses` : 'Total Expenses'}
          </Text>
          <Text className="text-white text-3xl font-bold mb-1">
            {selectedGroup?.currency || 'USD'} {totalAmount.toFixed(2)}
          </Text>
          <Text className="text-blue-100">
            {filteredExpenses.length} expense{filteredExpenses.length !== 1 ? 's' : ''}
            {selectedGroup ? ` in ${selectedGroup.name}` : ' across all groups'}
          </Text>
        </Animated.View>

        {/* Expenses List */}
        {filteredExpenses.length === 0 ? (
          <Animated.View 
            entering={FadeInUp.delay(300)}
            className="bg-white dark:bg-gray-800 rounded-2xl p-8 items-center shadow-sm"
          >
            <IconSymbol name="creditcard" size={48} color="#9CA3AF" />
            <Text className="text-gray-500 dark:text-gray-400 mt-4 text-center text-lg">
              {searchQuery ? 'No expenses match your search' : 
               selectedGroup ? `No expenses in ${selectedGroup.name} yet` : 
               'No expenses yet'}
            </Text>
            <Text className="text-gray-400 dark:text-gray-500 mt-2 text-center">
              {searchQuery ? 'Try a different search term' : 
               selectedGroup ? 'Add your first expense to this group!' : 
               'Create a group and add expenses to get started!'}
            </Text>
          </Animated.View>
        ) : (
          <View className="gap-4">
            {filteredExpenses.map((expense, index) => {
              const categoryColor = categoryColors[expense.category];
              const categoryIcon = categoryIcons[expense.category];
              const group = groups.find(g => g.id === expense.groupId);
              
              return (
                <Animated.View
                  key={expense.id}
                  entering={SlideInLeft.delay(300 + index * 100)}
                >
                  <TouchableOpacity
                    onPress={() => handleExpensePress(expense.id)}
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
                            <Text className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                              {expense.description}
                            </Text>
                          )}
                          {!selectedGroup && (
                            <View className="flex-row items-center mt-1">
                              <IconSymbol name="person.3.fill" size={12} color="#9CA3AF" />
                              <Text className="text-gray-500 dark:text-gray-400 text-xs ml-1">
                                {getGroupName(expense.groupId)}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                      
                      <View className="items-end">
                        <Text className="text-xl font-bold text-gray-900 dark:text-white">
                          {expense.currency} {expense.amount.toFixed(2)}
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
                          Paid by {getPayerName(expense)}
                        </Text>
                      </View>
                      
                      <View className="flex-row items-center">
                        <View className={`w-2 h-2 rounded-full mr-2 ${
                          expense.splits.every(s => s.settled) ? 'bg-green-500' : 'bg-yellow-500'
                        }`} />
                        <Text className="text-gray-600 dark:text-gray-300 text-sm">
                          {expense.splits.filter(s => s.settled).length}/{expense.splits.length} settled
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <AnimatedTouchableOpacity
        style={fabAnimatedStyle}
        onPress={handleAddExpense}
        className="absolute bottom-6 right-6 w-16 h-16 bg-blue-500 rounded-full items-center justify-center shadow-lg"
      >
        <IconSymbol name="plus" size={28} color="white" />
      </AnimatedTouchableOpacity>

      {/* Group Filter Modal */}
      <Modal
        visible={showGroupFilter}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGroupFilter(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <Animated.View 
            entering={FadeInUp}
            className="bg-white dark:bg-gray-800 rounded-t-3xl p-6 max-h-96"
          >
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Filter by Group
              </Text>
              <TouchableOpacity onPress={() => setShowGroupFilter(false)}>
                <IconSymbol name="xmark" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* All Groups Option */}
              <Animated.View entering={SlideInRight.delay(0)}>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedGroupId(null);
                    setShowGroupFilter(false);
                  }}
                  className={`flex-row items-center p-4 rounded-xl mb-2 ${
                    !selectedGroupId 
                      ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500' 
                      : 'bg-gray-50 dark:bg-gray-700'
                  }`}
                >
                  <View className="w-10 h-10 bg-gray-200 dark:bg-gray-600 rounded-full items-center justify-center mr-4">
                    <IconSymbol name="list.bullet" size={20} color="#6B7280" />
                  </View>
                  <View className="flex-1">
                    <Text className={`font-medium ${
                      !selectedGroupId 
                        ? 'text-blue-600 dark:text-blue-400' 
                        : 'text-gray-900 dark:text-white'
                    }`}>
                      All Groups
                    </Text>
                    <Text className="text-gray-500 dark:text-gray-400 text-sm">
                      {expenses.length} total expenses
                    </Text>
                  </View>
                  {!selectedGroupId && (
                    <IconSymbol name="checkmark" size={20} color="#3B82F6" />
                  )}
                </TouchableOpacity>
              </Animated.View>
              
              {/* Individual Groups */}
              {groups.map((group, index) => {
                const groupExpenses = expenses.filter(e => e.groupId === group.id);
                return (
                  <Animated.View
                    key={group.id}
                    entering={SlideInRight.delay((index + 1) * 50)}
                  >
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedGroupId(group.id);
                        setShowGroupFilter(false);
                      }}
                      className={`flex-row items-center p-4 rounded-xl mb-2 ${
                        selectedGroupId === group.id 
                          ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500' 
                          : 'bg-gray-50 dark:bg-gray-700'
                      }`}
                    >
                      <View className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full items-center justify-center mr-4">
                        <Text className="text-blue-600 dark:text-blue-400 font-medium">
                          {group.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text className={`font-medium ${
                          selectedGroupId === group.id 
                            ? 'text-blue-600 dark:text-blue-400' 
                            : 'text-gray-900 dark:text-white'
                        }`}>
                          {group.name}
                        </Text>
                        <Text className="text-gray-500 dark:text-gray-400 text-sm">
                          {groupExpenses.length} expense{groupExpenses.length !== 1 ? 's' : ''} • {group.members.length} member{group.members.length !== 1 ? 's' : ''}
                        </Text>
                      </View>
                      {selectedGroupId === group.id && (
                        <IconSymbol name="checkmark" size={20} color="#3B82F6" />
                      )}
                    </TouchableOpacity>
                  </Animated.View>
                );
              })}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}