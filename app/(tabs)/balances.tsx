import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { 
  FadeInDown, 
  SlideInUp,
  BounceIn,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence
} from 'react-native-reanimated';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useDataService } from '@/hooks/useDataService';
import { User, Group } from '@/types';

interface Balance {
  id: string;
  fromUser: User;
  toUser: User;
  amount: number;
  groupId: string;
  groupName: string;
}

interface Settlement {
  from: string;
  to: string;
  amount: number;
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export default function BalancesScreen() {
  const { groups, user: currentUser, createSettlement } = useDataService();
  const [balances, setBalances] = useState<Balance[]>([]);
  const [loading, setLoading] = useState(true);
  const settleScale = useSharedValue(1);

  const settleAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: settleScale.value }]
    };
  });

  useEffect(() => {
    calculateAllBalances();
  }, [groups, currentUser]);

  const calculateAllBalances = async () => {
    if (!currentUser || groups.length === 0) {
      setLoading(false);
      return;
    }

    try {
      const allBalances: Balance[] = [];
      
      // Calculate balances for each group
      for (const group of groups) {
        const { DataService } = await import('@/services/dataService');
        const { settlements } = await DataService.calculateBalances(group.id);
        
        // Convert settlements to balance format
        settlements.forEach((settlement, index) => {
          const fromUser = group.members.find(m => m.id === settlement.from);
          const toUser = group.members.find(m => m.id === settlement.to);
          
          if (fromUser && toUser && (fromUser.id === currentUser.id || toUser.id === currentUser.id)) {
            allBalances.push({
              id: `${group.id}-${settlement.from}-${settlement.to}-${index}`,
              fromUser,
              toUser,
              amount: settlement.amount,
              groupId: group.id,
              groupName: group.name
            });
          }
        });
      }
      
      setBalances(allBalances);
    } catch (error) {
      console.error('Error calculating balances:', error);
      Alert.alert('Error', 'Failed to calculate balances');
    } finally {
      setLoading(false);
    }
  };

  const handleSettle = async (balance: Balance) => {
    settleScale.value = withSequence(
      withSpring(1.1),
      withSpring(0.95),
      withSpring(1)
    );

    const isCurrentUserPaying = balance.fromUser.id === currentUser?.id;
    const otherUser = isCurrentUserPaying ? balance.toUser : balance.fromUser;
    
    Alert.alert(
      'Settle Payment',
      `Mark $${balance.amount.toFixed(2)} payment ${isCurrentUserPaying ? `to ${otherUser.name}` : `from ${otherUser.name}`} as settled?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Settle',
          onPress: async () => {
            try {
              await createSettlement({
                groupId: balance.groupId,
                fromUserId: balance.fromUser.id,
                toUserId: balance.toUser.id,
                amount: balance.amount,
                description: `Settlement for ${balance.groupName}`,
                settledAt: new Date()
              });
              
              // Recalculate balances after settlement
              await calculateAllBalances();
              
              Alert.alert('Success', 'Payment marked as settled!');
            } catch (error) {
              console.error('Error creating settlement:', error);
              Alert.alert('Error', 'Failed to record settlement');
            }
          }
        }
      ]
    );
  };

  const totalOwed = balances
    .filter(b => b.toUser.id === currentUser?.id)
    .reduce((sum, b) => sum + b.amount, 0);
    
  const totalOwe = balances
    .filter(b => b.fromUser.id === currentUser?.id)
    .reduce((sum, b) => sum + b.amount, 0);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900 justify-center items-center">
        <Text className="text-gray-600 dark:text-gray-300">Calculating balances...</Text>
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
        <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Balances
        </Text>
        <Text className="text-gray-600 dark:text-gray-300">
          Settle up with your friends
        </Text>
      </Animated.View>

      <ScrollView className="flex-1 px-6 py-4">
        {/* Summary Cards */}
        <View className="flex-row gap-4 mb-6">
          <Animated.View 
            entering={BounceIn.delay(200)}
            className="flex-1 bg-green-500 rounded-2xl p-4 shadow-lg"
          >
            <IconSymbol name="arrow.down.circle.fill" size={32} color="white" />
            <Text className="text-white text-lg font-semibold mt-2">You're owed</Text>
            <Text className="text-white text-2xl font-bold">
              ${totalOwed.toFixed(2)}
            </Text>
          </Animated.View>
          
          <Animated.View 
            entering={BounceIn.delay(300)}
            className="flex-1 bg-red-500 rounded-2xl p-4 shadow-lg"
          >
            <IconSymbol name="arrow.up.circle.fill" size={32} color="white" />
            <Text className="text-white text-lg font-semibold mt-2">You owe</Text>
            <Text className="text-white text-2xl font-bold">
              ${totalOwe.toFixed(2)}
            </Text>
          </Animated.View>
        </View>

        {/* Net Balance */}
        <Animated.View 
          entering={SlideInUp.delay(400)}
          className={`rounded-2xl p-4 mb-6 shadow-lg ${
            totalOwed - totalOwe >= 0 ? 'bg-green-100 dark:bg-green-900' : 'bg-red-100 dark:bg-red-900'
          }`}
        >
          <Text className={`text-lg font-semibold ${
            totalOwed - totalOwe >= 0 ? 'text-green-800 dark:text-green-200' : 'text-red-800 dark:text-red-200'
          }`}>
            Net Balance
          </Text>
          <Text className={`text-3xl font-bold ${
            totalOwed - totalOwe >= 0 ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'
          }`}>
            {totalOwed - totalOwe >= 0 ? '+' : ''}${(totalOwed - totalOwe).toFixed(2)}
          </Text>
        </Animated.View>

        {/* Individual Balances */}
        {balances.length > 0 ? (
          <>
            <Text className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Individual Balances
            </Text>
            
            <View className="gap-4">
              {balances.map((balance, index) => {
                const isOwed = balance.toUser.id === currentUser?.id;
                const otherUser = isOwed ? balance.fromUser : balance.toUser;
                
                return (
                  <Animated.View
                    key={balance.id}
                    entering={SlideInUp.delay(500 + index * 100)}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-lg border border-gray-100 dark:border-gray-700"
                  >
                    <View className="flex-row items-center justify-between mb-4">
                      <View className="flex-row items-center flex-1">
                        <View className={`w-12 h-12 rounded-full items-center justify-center mr-4 ${
                          isOwed ? 'bg-green-100 dark:bg-green-900' : 'bg-red-100 dark:bg-red-900'
                        }`}>
                          <IconSymbol 
                            name={isOwed ? 'arrow.down.circle.fill' : 'arrow.up.circle.fill'} 
                            size={24} 
                            color={isOwed ? '#10B981' : '#EF4444'} 
                          />
                        </View>
                        
                        <View className="flex-1">
                          <Text className="text-lg font-bold text-gray-900 dark:text-white">
                            {isOwed ? `${otherUser.name} owes you` : `You owe ${otherUser.name}`}
                          </Text>
                          <Text className="text-gray-600 dark:text-gray-300">
                            From {balance.groupName}
                          </Text>
                        </View>
                      </View>
                      
                      <Text className={`text-xl font-bold ${
                        isOwed ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                      }`}>
                        ${balance.amount.toFixed(2)}
                      </Text>
                    </View>
                    
                    <AnimatedTouchableOpacity
                      style={settleAnimatedStyle}
                      onPress={() => handleSettle(balance)}
                      className={`rounded-xl p-3 ${
                        isOwed ? 'bg-green-50 dark:bg-green-900' : 'bg-blue-50 dark:bg-blue-900'
                      }`}
                    >
                      <Text className={`font-semibold text-center ${
                        isOwed ? 'text-green-600 dark:text-green-300' : 'text-blue-600 dark:text-blue-300'
                      }`}>
                        {isOwed ? 'Record Payment' : 'Settle Up'}
                      </Text>
                    </AnimatedTouchableOpacity>
                  </Animated.View>
                );
              })}
            </View>
          </>
        ) : (
          <Animated.View 
            entering={SlideInUp.delay(500)}
            className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border border-gray-100 dark:border-gray-700 items-center"
          >
            <IconSymbol name="checkmark.circle.fill" size={64} color="#10B981" />
            <Text className="text-xl font-bold text-gray-900 dark:text-white mt-4 mb-2">
              All Settled Up!
            </Text>
            <Text className="text-gray-600 dark:text-gray-300 text-center">
              You don't owe anyone and no one owes you money.
            </Text>
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}