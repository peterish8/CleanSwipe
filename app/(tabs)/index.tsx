import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import { useAppStore } from '../../store/useAppStore';

export default function HomeScreen() {
  const themePreference = useAppStore((s) => s.themePreference);
  const isDark = themePreference === 'dark';

  return (
    <View
      className={`flex-1 items-center justify-center px-6 ${isDark ? 'bg-black' : 'bg-white'}`}
    >
      <Text className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-black'}`}>
        CleanSwipe
      </Text>
      <Text
        className={`mt-2 text-base text-center ${isDark ? 'text-neutral-300' : 'text-neutral-600'}`}
      >
        Clean up your screenshots and photos with on-device AI.
      </Text>
      <Text className={`mt-1 text-sm ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
        Theme: {themePreference}
      </Text>

      <Link href="/(tabs)/albums" className="mt-6">
        <Text className="text-base font-semibold text-neutral-800 dark:text-neutral-100">
          Start cleaning
        </Text>
      </Link>

      <Link href="/suggestions" className="mt-3">
        <Text className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
          View suggestions
        </Text>
      </Link>
    </View>
  );
}

