import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function PreviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View className="flex-1 bg-black px-4 pt-6">
      <Text className="text-xl font-semibold text-white">Preview</Text>
      <Text className="mt-2 text-sm text-neutral-400">Photo ID: {id}</Text>

      <View className="mt-6 flex-1 items-center justify-center">
        <Text className="text-neutral-500">
          Full-screen preview UI will be implemented here.
        </Text>
      </View>
    </View>
  );
}

