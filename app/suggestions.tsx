import { Text, View } from 'react-native';

export default function SuggestionsScreen() {
  return (
    <View className="flex-1 bg-white px-4 pt-6 dark:bg-black">
      <Text className="text-xl font-semibold text-black dark:text-white">Suggestions</Text>
      <Text className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        AI-powered cleanup suggestions will be listed here (e.g. expired OTPs, old receipts).
      </Text>
    </View>
  );
}

