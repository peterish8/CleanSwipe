import { Pressable, Text, View } from 'react-native';

import { useAppStore } from '../../store/useAppStore';

export default function SettingsScreen() {
  const themePreference = useAppStore((s) => s.themePreference);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const isDark = themePreference === 'dark';

  return (
    <View className={`flex-1 px-6 pt-6 ${isDark ? 'bg-black' : 'bg-white'}`}>
      <Text className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-black'}`}>
        Settings
      </Text>

      <View className="mt-6">
        <Text className={`text-base ${isDark ? 'text-neutral-300' : 'text-neutral-600'}`}>
          Theme preference: <Text className="font-semibold">{themePreference}</Text>
        </Text>

        <Pressable
          onPress={toggleTheme}
          className={`mt-3 rounded-xl px-4 py-3 ${
            isDark ? 'bg-neutral-800' : 'bg-neutral-100'
          }`}
        >
          <Text className={`text-base font-semibold ${isDark ? 'text-white' : 'text-black'}`}>
            Toggle theme
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

