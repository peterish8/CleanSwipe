import { Tabs } from 'expo-router';
import { useAppStore } from '../../store/useAppStore';

export default function TabsLayout() {
  const themePreference = useAppStore((s) => s.themePreference);
  const isDark = themePreference === 'dark';

  const bg = isDark ? '#000000' : '#ffffff';
  const fg = isDark ? '#ffffff' : '#000000';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: bg,
          borderTopColor: isDark ? '#262626' : '#e5e5e5',
        },
        tabBarActiveTintColor: fg,
        tabBarInactiveTintColor: isDark ? '#a3a3a3' : '#737373',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
        }}
      />
      <Tabs.Screen
        name="albums"
        options={{
          title: 'Albums',
        }}
      />
      <Tabs.Screen
        name="recycle"
        options={{
          title: 'Recycle',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
        }}
      />
    </Tabs>
  );
}

