import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useAppStore } from '../store/useAppStore';

export default function RootLayout() {
  const themePreference = useAppStore((s) => s.themePreference);
  const isDark = themePreference === 'dark';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: true,
          headerTitle: 'CleanSwipe',
          headerStyle: { backgroundColor: isDark ? '#000000' : '#ffffff' },
          headerTintColor: isDark ? '#ffffff' : '#000000',
        }}
      />
    </GestureHandlerRootView>
  );
}

