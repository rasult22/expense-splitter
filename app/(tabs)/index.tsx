import { IconSymbol } from '@/components/ui/IconSymbol';
import { useDataService } from '@/hooks/useDataService';
import { Group } from '@/types';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeInRight,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export default function GroupsScreen() {
  const router = useRouter()
  const { groups, isLoading, user, createGroup, deleteGroup } = useDataService();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [joinCode, setJoinCode] = useState('');

  const scaleValue = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleValue.value }]
    };
  });

  const handleCreateGroup = () => {
    scaleValue.value = withSpring(0.95, {}, () => {
      scaleValue.value = withSpring(1);
    });
    setShowCreateModal(true);
  };

  const handleJoinGroup = () => {
    setShowJoinModal(true);
  };

  const submitCreateGroup = async () => {
    if (!newGroupName.trim()) {
      Alert.alert('Error', 'Please enter a group name');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'User not found');
      return;
    }

    try {
      await createGroup({
        name: newGroupName,
        description: newGroupDescription,
        members: [user],
        currency: 'USD',
        createdBy: user.id,
        isActive: true
      });
      
      setNewGroupName('');
      setNewGroupDescription('');
      setShowCreateModal(false);
      Alert.alert('Success', 'Group created successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to create group');
    }
  };

  const submitJoinGroup = () => {
    if (!joinCode.trim()) {
      Alert.alert('Error', 'Please enter a group code');
      return;
    }
    
    // For now, show a placeholder since we don't have backend
    Alert.alert('Join Group', `Joining group with code: ${joinCode}\n\nNote: This feature requires backend integration.`);
    setJoinCode('');
    setShowJoinModal(false);
  };
  const handleGroupPress = (groupId: string) => {
    router.push(`/group/${groupId}`);
  };

  const handleDeleteGroup = (group: Group) => {
    Alert.alert(
      'Delete Group',
      `Are you sure you want to delete "${group.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteGroup(group.id);
              Alert.alert('Success', 'Group deleted successfully!');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete group');
            }
          }
        }
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900 justify-center items-center">
        <Text className="text-gray-600 dark:text-gray-300 text-lg">Loading groups...</Text>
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
          Your Groups
        </Text>
        <Text className="text-gray-600 dark:text-gray-300">
          Manage expenses with friends and roommates
        </Text>
      </Animated.View>

      <ScrollView className="flex-1 px-6 py-4">
        {/* Action Buttons */}
        <Animated.View 
          entering={FadeInRight.delay(200)}
          className="flex-row gap-4 mb-6"
        >
          <AnimatedTouchableOpacity
            style={animatedStyle}
            onPress={handleCreateGroup}
            className="flex-1 bg-blue-500 rounded-2xl p-4 flex-row items-center justify-center shadow-lg"
          >
            <IconSymbol name="plus.circle.fill" size={24} color="white" />
            <Text className="text-white font-semibold ml-2 text-lg">Create Group</Text>
          </AnimatedTouchableOpacity>

          <AnimatedTouchableOpacity
            onPress={handleJoinGroup}
            className="flex-1 bg-green-500 rounded-2xl p-4 flex-row items-center justify-center shadow-lg"
          >
            <IconSymbol name="person.badge.plus.fill" size={24} color="white" />
            <Text className="text-white font-semibold ml-2 text-lg">Join Group</Text>
          </AnimatedTouchableOpacity>
        </Animated.View>

        {/* Groups List */}
        <View className="gap-4">
          {groups.length === 0 ? (
            <Animated.View
              entering={FadeInDown.delay(300)}
              className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border border-gray-100 dark:border-gray-700 items-center"
            >
              <IconSymbol name="person.3" size={48} color="#9CA3AF" />
              <Text className="text-gray-500 dark:text-gray-400 text-lg font-medium mt-4 mb-2">
                No groups yet
              </Text>
              <Text className="text-gray-400 dark:text-gray-500 text-center">
                Create your first group to start splitting expenses with friends!
              </Text>
            </Animated.View>
          ) : (
            groups.map((group, index) => (
              <TouchableOpacity
                key={group.id}
                onPress={() => handleGroupPress(group.id)}
                className="mb-4"
              >
                <Animated.View
                  entering={SlideInRight.delay(300 + index * 100)}
                  className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm"
                >
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="text-xl font-bold text-gray-900 dark:text-white flex-1">
                      {group.name}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleDeleteGroup(group)}
                      className="ml-2 p-2"
                    >
                      <IconSymbol name="trash" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                  
                  {group.description && (
                    <Text className="text-gray-600 dark:text-gray-300 mb-3">
                      {group.description}
                    </Text>
                  )}
                  
                  <View className="flex-row items-center justify-between mb-4">
                    <View className="flex-row items-center">
                      <IconSymbol name="person.3.fill" size={20} color="#6B7280" />
                      <Text className="text-gray-600 dark:text-gray-300 ml-2">
                        {group.members.length} members
                      </Text>
                    </View>
                    
                    <View className="flex-row items-center">
                      <IconSymbol name="dollarsign.circle.fill" size={20} color="#6B7280" />
                      <Text className="text-gray-600 dark:text-gray-300 ml-2">
                        {group.currency}
                      </Text>
                    </View>
                  </View>
                  
                  <TouchableOpacity className="bg-blue-50 dark:bg-blue-900 rounded-xl p-3">
                    <Text className="text-blue-600 dark:text-blue-300 font-semibold text-center">
                      View Details
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              </TouchableOpacity>
              ))
            )}
        </View>
      </ScrollView>

      {/* Create Group Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView className="flex-1 bg-white dark:bg-gray-900">
          <View className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <View className="flex-row items-center justify-between">
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Text className="text-blue-500 text-lg">Cancel</Text>
              </TouchableOpacity>
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Create Group
              </Text>
              <TouchableOpacity onPress={submitCreateGroup}>
                <Text className="text-blue-500 text-lg font-semibold">Create</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <ScrollView className="flex-1 px-6 py-6">
            <View className="mb-6">
              <Text className="text-gray-700 dark:text-gray-300 font-medium mb-2">
                Group Name *
              </Text>
              <TextInput
                value={newGroupName}
                onChangeText={setNewGroupName}
                placeholder="Enter group name"
                className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-900 dark:text-white"
                placeholderTextColor="#9CA3AF"
              />
            </View>
            
            <View className="mb-6">
              <Text className="text-gray-700 dark:text-gray-300 font-medium mb-2">
                Description (Optional)
              </Text>
              <TextInput
                value={newGroupDescription}
                onChangeText={setNewGroupDescription}
                placeholder="What's this group for?"
                multiline
                numberOfLines={3}
                className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-900 dark:text-white"
                placeholderTextColor="#9CA3AF"
                textAlignVertical="top"
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Join Group Modal */}
      <Modal
        visible={showJoinModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView className="flex-1 bg-white dark:bg-gray-900">
          <View className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <View className="flex-row items-center justify-between">
              <TouchableOpacity onPress={() => setShowJoinModal(false)}>
                <Text className="text-blue-500 text-lg">Cancel</Text>
              </TouchableOpacity>
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Join Group
              </Text>
              <TouchableOpacity onPress={submitJoinGroup}>
                <Text className="text-blue-500 text-lg font-semibold">Join</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <ScrollView className="flex-1 px-6 py-6">
            <View className="mb-6">
              <Text className="text-gray-700 dark:text-gray-300 font-medium mb-2">
                Group Code
              </Text>
              <TextInput
                value={joinCode}
                onChangeText={setJoinCode}
                placeholder="Enter group invitation code"
                className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-900 dark:text-white"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
              />
            </View>
            
            <View className="bg-blue-50 dark:bg-blue-900 rounded-xl p-4">
              <Text className="text-blue-800 dark:text-blue-200 text-sm">
                💡 Ask a group member to share their group invitation code with you.
              </Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}


