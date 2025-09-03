import React, { useState } from 'react';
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

interface Balance {
  id: string;
  fromUser: string;
  toUser: string;
  amount: number;
  currency: string;
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export default function BalancesScreen() {
  const [balances, setBalances] = useState<Balance[]>([
    {
      id: '1',
      fromUser: 'Alice',
      toUser: 'You',
      amount: 25.17,
      currency: 'USD'
    },
    {
      id: '2',
      fromUser: 'Bob',
      toUser: 'You',
      amount: 55.16,
      currency: 'USD'
    },
    {
      id: '3',
      fromUser: 'You',
      toUser: 'Charlie',
      amount: 15.00,
      currency: 'USD'
    }
  ]);

  const settleScale = useSharedValue(1);

  const settleAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: settleScale.value }]
    };
  });

  const handleSettle = (balanceId: string) => {
    settleScale.value = withSequence(
      withSpring(1.1),
      withSpring(0.95),
      withSpring(1)
    );
    Alert.alert('Settle Up', 'Mark this payment as settled?');
  };

  const totalOwed = balances
    .filter(b => b.toUser === 'You')
    .reduce((sum, b) => sum + b.amount, 0);
    
  const totalOwe = balances
    .filter(b => b.fromUser === 'You')
    .reduce((sum, b) => sum + b.amount, 0);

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
        <Text className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          Individual Balances
        </Text>
        
        <View className="gap-4">
          {balances.map((balance, index) => {
            const isOwed = balance.toUser === 'You';
            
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
                        {isOwed ? `${balance.fromUser} owes you` : `You owe ${balance.toUser}`}
                      </Text>
                      <Text className="text-gray-600 dark:text-gray-300">
                        From shared expenses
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
                  onPress={() => handleSettle(balance.id)}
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
      </ScrollView>
    </SafeAreaView>
  );
}