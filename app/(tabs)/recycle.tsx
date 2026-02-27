import { Text, View } from 'react-native';

export default function RecycleScreen() {
  return (
    <View className="flex-1 bg-white px-4 pt-6 dark:bg-black">
      <Text className="text-xl font-semibold text-black dark:text-white">Recycle Bin</Text>
      <Text className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Photos you send to the bin will appear here before permanent deletion.
      </Text>
    </View>
  );
}

