import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function SwipeScreen() {
  const { albumId, categoryId } = useLocalSearchParams<{
    albumId?: string;
    categoryId?: string;
  }>();

  return (
    <View className="flex-1 bg-black px-4 pt-6">
      <Text className="text-xl font-semibold text-white">Swipe Session</Text>
      <Text className="mt-2 text-sm text-neutral-400">
        Album: {albumId ?? 'all'} · Category: {categoryId ?? 'all'}
      </Text>

      <View className="mt-6 flex-1 items-center justify-center">
        <Text className="text-neutral-400">
          Swipe deck UI will be implemented here using Reanimated & Gesture Handler.
        </Text>
      </View>
    </View>
  );
}

