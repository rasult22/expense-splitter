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
  withSpring
} from 'react-native-reanimated';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useDataService } from '@/hooks/useDataService';
import { Group, ExpenseCategory, ExpenseSplit, Expense } from '@/types';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

const categories: { key: ExpenseCategory; label: string; icon: string; color: string }[] = [
  { key: 'food', label: 'Food & Dining', icon: 'fork.knife', color: '#EF4444' },
  { key: 'transport', label: 'Transportation', icon: 'car.fill', color: '#3B82F6' },
  { key: 'accommodation', label: 'Accommodation', icon: 'house.fill', color: '#10B981' },
  { key: 'entertainment', label: 'Entertainment', icon: 'gamecontroller.fill', color: '#8B5CF6' },
  { key: 'shopping', label: 'Shopping', icon: 'bag.fill', color: '#F59E0B' },
  { key: 'utilities', label: 'Utilities', icon: 'bolt.fill', color: '#06B6D4' },
  { key: 'other', label: 'Other', icon: 'ellipsis.circle.fill', color: '#6B7280' }
];

const splitTypes = [
  { key: 'equal', label: 'Split Equally', icon: 'equal.circle.fill' },
  { key: 'percentage', label: 'By Percentage', icon: 'percent' },
  { key: 'custom', label: 'Custom Amounts', icon: 'slider.horizontal.3' }
];

export default function EditExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { groups, expenses, user, updateExpense } = useDataService();
  
  const [expense, setExpense] = useState<Expense | null>(null);
  const [group, setGroup] = useState<Group | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('other');
  const [splitType, setSplitType] = useState<'equal' | 'percentage' | 'custom'>('equal');
  const [splits, setSplits] = useState<ExpenseSplit[]>([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const submitScale = useSharedValue(1);

  useEffect(() => {
    if (id && expenses.length > 0) {
      const foundExpense = expenses.find(e => e.id === id);
      if (foundExpense) {
        setExpense(foundExpense);
        setTitle(foundExpense.title);
        setDescription(foundExpense.description || '');
        setAmount(foundExpense.amount.toString());
        setCategory(foundExpense.category);
        setSplitType(foundExpense.splitType);
        setSplits(foundExpense.splits);
        
        // Find the group
        const foundGroup = groups.find(g => g.id === foundExpense.groupId);
        setGroup(foundGroup || null);
      }
    }
  }, [id, expenses, groups]);

  useEffect(() => {
    // Recalculate splits when amount or split type changes
    if (group && amount) {
      const totalAmount = parseFloat(amount) || 0;
      const memberCount = group.members.length;
      
      if (splitType === 'equal') {
        const equalAmount = totalAmount / memberCount;
        setSplits(prev => prev.map(split => ({
          ...split,
          amount: equalAmount,
          percentage: 100 / memberCount
        })));
      }
    }
  }, [amount, splitType, group]);

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter an expense title');
      return;
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    
    if (!expense || !group || !user) {
      Alert.alert('Error', 'Expense, group or user not found');
      return;
    }

    // Validate splits
    const totalSplitAmount = splits.reduce((sum, split) => sum + split.amount, 0);
    const expenseAmount = parseFloat(amount);
    
    if (Math.abs(totalSplitAmount - expenseAmount) > 0.01) {
      Alert.alert('Error', 'Split amounts must equal the total expense amount');
      return;
    }

    setIsSubmitting(true);
    submitScale.value = withSpring(0.95);

    try {
      await updateExpense(expense.id, {
        title: title.trim(),
        description: description.trim(),
        amount: expenseAmount,
        category,
        splitType,
        splits
      });
      
      Alert.alert('Success', 'Expense updated successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to update expense');
    } finally {
      setIsSubmitting(false);
      submitScale.value = withSpring(1);
    }
  };

  const updateSplitAmount = (userId: string, newAmount: number) => {
    setSplits(prev => prev.map(split => 
      split.userId === userId ? { ...split, amount: newAmount } : split
    ));
  };

  const updateSplitPercentage = (userId: string, percentage: number) => {
    const totalAmount = parseFloat(amount) || 0;
    const newAmount = (totalAmount * percentage) / 100;
    setSplits(prev => prev.map(split => 
      split.userId === userId 
        ? { ...split, amount: newAmount, percentage } 
        : split
    ));
  };

  const submitAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: submitScale.value }],
    };
  });

  if (!expense || !group) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-600 dark:text-gray-400">Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const selectedCategory = categories.find(cat => cat.key === category) || categories[categories.length - 1];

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
            Edit Expense
          </Text>
          <View className="w-6" />
        </View>
      </Animated.View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Basic Info */}
        <Animated.View 
          entering={FadeInDown.delay(200)}
          className="mx-6 mt-6 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
        >
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Expense Details
          </Text>
          
          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Title *
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Enter expense title"
              className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-900 dark:text-white"
              placeholderTextColor="#9CA3AF"
            />
          </View>

          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Add a description (optional)"
              multiline
              numberOfLines={3}
              className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-900 dark:text-white"
              placeholderTextColor="#9CA3AF"
              textAlignVertical="top"
            />
          </View>

          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Amount ({group.currency}) *
            </Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              keyboardType="decimal-pad"
              className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-900 dark:text-white text-lg font-semibold"
              placeholderTextColor="#9CA3AF"
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Category
            </Text>
            <TouchableOpacity
              onPress={() => setShowCategoryModal(true)}
              className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl flex-row items-center justify-between"
            >
              <View className="flex-row items-center">
                <View 
                  className="w-8 h-8 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: selectedCategory.color + '20' }}
                >
                  <IconSymbol 
                    name={selectedCategory.icon} 
                    size={16} 
                    color={selectedCategory.color} 
                  />
                </View>
                <Text className="text-gray-900 dark:text-white font-medium">
                  {selectedCategory.label}
                </Text>
              </View>
              <IconSymbol name="chevron.right" size={16} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Split Configuration */}
        <Animated.View 
          entering={FadeInDown.delay(300)}
          className="mx-6 mt-4 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
        >
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Split Between
          </Text>
          
          {/* Split Type Selection */}
          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Split Type
            </Text>
            <View className="flex-row space-x-2">
              {splitTypes.map((type) => (
                <TouchableOpacity
                  key={type.key}
                  onPress={() => setSplitType(type.key as any)}
                  className={`flex-1 p-3 rounded-lg border-2 ${
                    splitType === type.key 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                      : 'border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700'
                  }`}
                >
                  <View className="items-center">
                    <IconSymbol 
                      name={type.icon} 
                      size={20} 
                      color={splitType === type.key ? '#3B82F6' : '#9CA3AF'} 
                    />
                    <Text className={`text-xs mt-1 text-center ${
                      splitType === type.key 
                        ? 'text-blue-600 dark:text-blue-400 font-medium' 
                        : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      {type.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Members Split */}
          <View>
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Members ({group.members.length})
            </Text>
            {group.members.map((member, index) => {
              const memberSplit = splits.find(s => s.userId === member.id);
              return (
                <Animated.View
                  key={member.id}
                  entering={SlideInRight.delay(400 + index * 100)}
                  className="flex-row items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                >
                  <View className="flex-row items-center flex-1">
                    <View className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full items-center justify-center mr-3">
                      <Text className="text-blue-600 dark:text-blue-400 font-medium text-sm">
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
                  
                  <View className="flex-row items-center">
                    {splitType === 'percentage' && (
                      <View className="mr-3">
                        <TextInput
                          value={memberSplit?.percentage?.toFixed(1) || '0.0'}
                          onChangeText={(text) => {
                            const percentage = parseFloat(text) || 0;
                            updateSplitPercentage(member.id, percentage);
                          }}
                          keyboardType="decimal-pad"
                          className="w-16 p-2 bg-gray-50 dark:bg-gray-700 rounded text-center text-gray-900 dark:text-white"
                        />
                        <Text className="text-xs text-gray-500 dark:text-gray-400 text-center mt-1">%</Text>
                      </View>
                    )}
                    
                    {splitType === 'custom' ? (
                      <View>
                        <TextInput
                          value={memberSplit?.amount.toFixed(2) || '0.00'}
                          onChangeText={(text) => {
                            const amount = parseFloat(text) || 0;
                            updateSplitAmount(member.id, amount);
                          }}
                          keyboardType="decimal-pad"
                          className="w-20 p-2 bg-gray-50 dark:bg-gray-700 rounded text-center text-gray-900 dark:text-white"
                        />
                        <Text className="text-xs text-gray-500 dark:text-gray-400 text-center mt-1">{group.currency}</Text>
                      </View>
                    ) : (
                      <View>
                        <Text className="text-gray-900 dark:text-white font-semibold">
                          {group.currency} {memberSplit?.amount.toFixed(2) || '0.00'}
                        </Text>
                        {splitType === 'percentage' && (
                          <Text className="text-xs text-gray-500 dark:text-gray-400 text-center">
                            {memberSplit?.percentage?.toFixed(1) || '0.0'}%
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                </Animated.View>
              );
            })}
            
            {/* Total Validation */}
            <View className="mt-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <View className="flex-row justify-between items-center">
                <Text className="text-gray-700 dark:text-gray-300 font-medium">Total Split:</Text>
                <Text className={`font-bold ${
                  Math.abs(splits.reduce((sum, split) => sum + split.amount, 0) - parseFloat(amount || '0')) < 0.01
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {group.currency} {splits.reduce((sum, split) => sum + split.amount, 0).toFixed(2)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center mt-1">
                <Text className="text-gray-700 dark:text-gray-300 font-medium">Expense Amount:</Text>
                <Text className="text-gray-900 dark:text-white font-bold">
                  {group.currency} {parseFloat(amount || '0').toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Submit Button */}
        <Animated.View 
          entering={FadeInDown.delay(400)}
          className="mx-6 mt-6 mb-8"
        >
          <AnimatedTouchableOpacity
            style={submitAnimatedStyle}
            onPress={handleSubmit}
            disabled={isSubmitting}
            className={`p-4 rounded-2xl items-center ${
              isSubmitting 
                ? 'bg-gray-400 dark:bg-gray-600' 
                : 'bg-blue-500'
            }`}
          >
            <Text className="text-white font-bold text-lg">
              {isSubmitting ? 'Updating...' : 'Update Expense'}
            </Text>
          </AnimatedTouchableOpacity>
        </Animated.View>
      </ScrollView>

      {/* Category Selection Modal */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <Animated.View 
            entering={FadeInUp}
            className="bg-white dark:bg-gray-800 rounded-t-3xl p-6 max-h-96"
          >
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Select Category
              </Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                <IconSymbol name="xmark" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {categories.map((cat, index) => (
                <Animated.View
                  key={cat.key}
                  entering={SlideInRight.delay(index * 50)}
                >
                  <TouchableOpacity
                    onPress={() => {
                      setCategory(cat.key);
                      setShowCategoryModal(false);
                    }}
                    className={`flex-row items-center p-4 rounded-xl mb-2 ${
                      category === cat.key 
                        ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500' 
                        : 'bg-gray-50 dark:bg-gray-700'
                    }`}
                  >
                    <View 
                      className="w-10 h-10 rounded-full items-center justify-center mr-4"
                      style={{ backgroundColor: cat.color + '20' }}
                    >
                      <IconSymbol name={cat.icon} size={20} color={cat.color} />
                    </View>
                    <Text className={`font-medium ${
                      category === cat.key 
                        ? 'text-blue-600 dark:text-blue-400' 
                        : 'text-gray-900 dark:text-white'
                    }`}>
                      {cat.label}
                    </Text>
                    {category === cat.key && (
                      <View className="ml-auto">
                        <IconSymbol name="checkmark" size={20} color="#3B82F6" />
                      </View>
                    )}
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}