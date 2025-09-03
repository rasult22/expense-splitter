import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { 
  FadeInDown, 
  SlideInRight,
  BounceIn
} from 'react-native-reanimated';
import { IconSymbol } from '@/components/ui/IconSymbol';

interface MenuItem {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  action: () => void;
}

export default function ProfileScreen() {
  const menuItems: MenuItem[] = [
    {
      id: '1',
      title: 'Account Settings',
      subtitle: 'Manage your profile and preferences',
      icon: 'person.circle.fill',
      color: '#3B82F6',
      action: () => Alert.alert('Account Settings', 'Coming soon!')
    },
    {
      id: '2',
      title: 'Notifications',
      subtitle: 'Configure expense and payment alerts',
      icon: 'bell.fill',
      color: '#10B981',
      action: () => Alert.alert('Notifications', 'Coming soon!')
    },
    {
      id: '3',
      title: 'Currency Settings',
      subtitle: 'Set your default currency',
      icon: 'dollarsign.circle.fill',
      color: '#F59E0B',
      action: () => Alert.alert('Currency', 'Coming soon!')
    },
    {
      id: '4',
      title: 'Export Data',
      subtitle: 'Download your expense history',
      icon: 'square.and.arrow.up.fill',
      color: '#8B5CF6',
      action: () => Alert.alert('Export', 'Coming soon!')
    },
    {
      id: '5',
      title: 'Help & Support',
      subtitle: 'Get help and contact support',
      icon: 'questionmark.circle.fill',
      color: '#06B6D4',
      action: () => Alert.alert('Help', 'Coming soon!')
    }
  ];

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <Animated.View 
        entering={FadeInDown.delay(100)}
        className="px-6 py-4 bg-white dark:bg-gray-800 shadow-sm"
      >
        <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Profile
        </Text>
        <Text className="text-gray-600 dark:text-gray-300">
          Manage your account and settings
        </Text>
      </Animated.View>

      <ScrollView className="flex-1 px-6 py-4">
        {/* User Info Card */}
        <Animated.View 
          entering={BounceIn.delay(200)}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 mb-6 shadow-lg"
        >
          <View className="items-center">
            <View className="w-20 h-20 bg-white rounded-full items-center justify-center mb-4">
              <IconSymbol name="person.fill" size={40} color="#3B82F6" />
            </View>
            <Text className="text-white text-2xl font-bold mb-1">John Doe</Text>
            <Text className="text-blue-100">john.doe@example.com</Text>
            <View className="bg-white bg-opacity-20 rounded-full px-4 py-2 mt-3">
              <Text className="text-white font-semibold">Premium Member</Text>
            </View>
          </View>
        </Animated.View>

        {/* Menu Items */}
        <View className="gap-3">
          {menuItems.map((item, index) => (
            <Animated.View
              key={item.id}
              entering={SlideInRight.delay(300 + index * 100)}
            >
              <TouchableOpacity
                onPress={item.action}
                className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-lg border border-gray-100 dark:border-gray-700"
              >
                <View className="flex-row items-center">
                  <View 
                    className="w-12 h-12 rounded-full items-center justify-center mr-4"
                    style={{ backgroundColor: item.color + '20' }}
                  >
                    <IconSymbol name={item.icon} size={24} color={item.color} />
                  </View>
                  
                  <View className="flex-1">
                    <Text className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                      {item.title}
                    </Text>
                    <Text className="text-gray-600 dark:text-gray-300 text-sm">
                      {item.subtitle}
                    </Text>
                  </View>
                  
                  <IconSymbol name="chevron.right" size={20} color="#6B7280" />
                </View>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        {/* App Info */}
        <Animated.View 
          entering={FadeInDown.delay(800)}
          className="mt-8 items-center"
        >
          <Text className="text-gray-500 dark:text-gray-400 text-sm mb-2">
            Expense Splitter v1.0.0
          </Text>
          <Text className="text-gray-400 dark:text-gray-500 text-xs">
            Made with ❤️ for better expense tracking
          </Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}