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
import { Group, ExpenseCategory, ExpenseSplit } from '@/types';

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

export default function CreateExpenseScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const router = useRouter();
  const { groups, user, createExpense } = useDataService();
  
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
    if (groupId && groups.length > 0) {
      const foundGroup = groups.find(g => g.id === groupId);
      setGroup(foundGroup || null);
      
      if (foundGroup) {
        // Initialize equal splits for all members
        const initialSplits: ExpenseSplit[] = foundGroup.members.map(member => ({
          userId: member.id,
          amount: 0,
          settled: false
        }));
        setSplits(initialSplits);
      }
    }
  }, [groupId, groups]);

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
    
    if (!group || !user) {
      Alert.alert('Error', 'Group or user not found');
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
      await createExpense({
        groupId: group.id,
        title: title.trim(),
        description: description.trim(),
        amount: expenseAmount,
        currency: group.currency,
        paidBy: user.id,
        splitType,
        splits,
        category,
        date: new Date()
      });
      
      Alert.alert('Success', 'Expense created successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to create expense');
    } finally {
      setIsSubmitting(false);
      submitScale.value = withSpring(1);
    }
  };

  const updateSplitAmount = (userId: string, newAmount: string) => {
    const numAmount = parseFloat(newAmount) || 0;
    setSplits(prev => prev.map(split => 
      split.userId === userId 
        ? { ...split, amount: numAmount }
        : split
    ));
  };

  const updateSplitPercentage = (userId: string, newPercentage: string) => {
    const percentage = parseFloat(newPercentage) || 0;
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

  const selectedCategory = categories.find(cat => cat.key === category)!;
  const totalSplitAmount = splits.reduce((sum, split) => sum + split.amount, 0);
  const expenseAmount = parseFloat(amount) || 0;
  const isValidSplit = Math.abs(totalSplitAmount - expenseAmount) < 0.01;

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
            Add Expense
          </Text>
          <View className="w-6" />
        </View>
        <Text className="text-center text-gray-600 dark:text-gray-400 mt-1">
          {group.name}
        </Text>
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
            <Text className="text-gray-700 dark:text-gray-300 font-medium mb-2">
              Title *
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Enter expense title"
              placeholderTextColor="#9CA3AF"
              className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-900 dark:text-white"
            />
          </View>

          <View className="mb-4">
            <Text className="text-gray-700 dark:text-gray-300 font-medium mb-2">
              Description
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Optional description"
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
              className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-900 dark:text-white"
            />
          </View>

          <View className="mb-4">
            <Text className="text-gray-700 dark:text-gray-300 font-medium mb-2">
              Amount ({group.currency}) *
            </Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor="#9CA3AF"
              keyboardType="decimal-pad"
              className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl text-gray-900 dark:text-white text-lg font-medium"
            />
          </View>

          <View>
            <Text className="text-gray-700 dark:text-gray-300 font-medium mb-2">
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

        {/* Split Type */}
        <Animated.View 
          entering={FadeInDown.delay(300)}
          className="mx-6 mt-4 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
        >
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            How to Split
          </Text>
          
          {splitTypes.map((type, index) => (
            <TouchableOpacity
              key={type.key}
              onPress={() => setSplitType(type.key as any)}
              className={`p-4 rounded-xl mb-3 flex-row items-center justify-between ${
                splitType === type.key 
                  ? 'bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700' 
                  : 'bg-gray-50 dark:bg-gray-700'
              }`}
            >
              <View className="flex-row items-center">
                <IconSymbol 
                  name={type.icon} 
                  size={20} 
                  color={splitType === type.key ? '#3B82F6' : '#9CA3AF'} 
                />
                <Text className={`ml-3 font-medium ${
                  splitType === type.key 
                    ? 'text-blue-600 dark:text-blue-400' 
                    : 'text-gray-700 dark:text-gray-300'
                }`}>
                  {type.label}
                </Text>
              </View>
              {splitType === type.key && (
                <IconSymbol name="checkmark.circle.fill" size={20} color="#3B82F6" />
              )}
            </TouchableOpacity>
          ))}
        </Animated.View>

        {/* Split Details */}
        {amount && (
          <Animated.View 
            entering={FadeInDown.delay(400)}
            className="mx-6 mt-4 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
          >
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                Split Details
              </Text>
              <Text className={`font-medium ${
                isValidSplit ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'
              }`}>
                {group.currency} {totalSplitAmount.toFixed(2)} / {expenseAmount.toFixed(2)}
              </Text>
            </View>

            {group.members.map((member, index) => {
              const split = splits.find(s => s.userId === member.id);
              if (!split) return null;

              return (
                <View key={member.id} className="mb-4 last:mb-0">
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center">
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
                  </View>

                  {splitType === 'equal' && (
                    <View className="ml-11">
                      <Text className="text-gray-600 dark:text-gray-400">
                        {group.currency} {split.amount.toFixed(2)} (Equal split)
                      </Text>
                    </View>
                  )}

                  {splitType === 'percentage' && (
                    <View className="ml-11 flex-row items-center space-x-2">
                      <TextInput
                        value={split.percentage?.toString() || ''}
                        onChangeText={(value) => updateSplitPercentage(member.id, value)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                        keyboardType="decimal-pad"
                        className="flex-1 p-2 bg-gray-50 dark:bg-gray-700 rounded text-gray-900 dark:text-white"
                      />
                      <Text className="text-gray-600 dark:text-gray-400">%</Text>
                      <Text className="text-gray-600 dark:text-gray-400 w-20 text-right">
                        {group.currency} {split.amount.toFixed(2)}
                      </Text>
                    </View>
                  )}

                  {splitType === 'custom' && (
                    <View className="ml-11">
                      <TextInput
                        value={split.amount.toString()}
                        onChangeText={(value) => updateSplitAmount(member.id, value)}
                        placeholder="0.00"
                        placeholderTextColor="#9CA3AF"
                        keyboardType="decimal-pad"
                        className="p-2 bg-gray-50 dark:bg-gray-700 rounded text-gray-900 dark:text-white"
                      />
                    </View>
                  )}
                </View>
              );
            })}

            {!isValidSplit && (
              <View className="mt-4 p-3 bg-red-50 dark:bg-red-900 rounded-lg">
                <Text className="text-red-600 dark:text-red-400 text-sm">
                  ⚠️ Split amounts must equal the total expense amount
                </Text>
              </View>
            )}
          </Animated.View>
        )}

        {/* Submit Button */}
        <Animated.View 
          entering={FadeInDown.delay(500)}
          className="mx-6 mt-6 mb-8"
        >
          <AnimatedTouchableOpacity
            style={submitAnimatedStyle}
            onPress={handleSubmit}
            disabled={isSubmitting || !isValidSplit || !title.trim() || !amount}
            className={`p-4 rounded-xl items-center ${
              isSubmitting || !isValidSplit || !title.trim() || !amount
                ? 'bg-gray-300 dark:bg-gray-600'
                : 'bg-blue-500'
            }`}
          >
            <Text className={`font-semibold text-lg ${
              isSubmitting || !isValidSplit || !title.trim() || !amount
                ? 'text-gray-500 dark:text-gray-400'
                : 'text-white'
            }`}>
              {isSubmitting ? 'Creating...' : 'Create Expense'}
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
            entering={SlideInRight}
            className="bg-white dark:bg-gray-800 rounded-t-3xl p-6 max-h-96"
          >
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Select Category
              </Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                <IconSymbol name="xmark.circle.fill" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {categories.map((cat, index) => (
                <TouchableOpacity
                  key={cat.key}
                  onPress={() => {
                    setCategory(cat.key);
                    setShowCategoryModal(false);
                  }}
                  className={`p-4 rounded-xl mb-3 flex-row items-center justify-between ${
                    category === cat.key 
                      ? 'bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700' 
                      : 'bg-gray-50 dark:bg-gray-700'
                  }`}
                >
                  <View className="flex-row items-center">
                    <View 
                      className="w-10 h-10 rounded-full items-center justify-center mr-3"
                      style={{ backgroundColor: cat.color + '20' }}
                    >
                      <IconSymbol name={cat.icon} size={20} color={cat.color} />
                    </View>
                    <Text className={`font-medium ${
                      category === cat.key 
                        ? 'text-blue-600 dark:text-blue-400' 
                        : 'text-gray-700 dark:text-gray-300'
                    }`}>
                      {cat.label}
                    </Text>
                  </View>
                  {category === cat.key && (
                    <IconSymbol name="checkmark.circle.fill" size={20} color="#3B82F6" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}