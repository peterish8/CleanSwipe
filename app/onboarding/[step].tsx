import { useLocalSearchParams, Link } from 'expo-router';
import { Text, View } from 'react-native';

const steps: Record<string, { title: string; body: string; next?: string }> = {
  welcome: {
    title: 'Welcome to CleanSwipe',
    body: 'Clean up your screenshots and photos with a fully offline, on-device AI flow.',
    next: 'privacy',
  },
  privacy: {
    title: 'Privacy-first by design',
    body: 'All analysis happens on your device. No servers, no accounts, no cloud.',
    next: 'swipes',
  },
  swipes: {
    title: 'Swipe-to-clean',
    body: 'Swipe cards left/right/up/down to decide what to keep, archive, or remove.',
  },
};

export default function OnboardingStepScreen() {
  const { step = 'welcome' } = useLocalSearchParams<{ step?: string }>();
  const content = steps[step] ?? steps.welcome;

  return (
    <View className="flex-1 bg-black px-6 pt-16">
      <Text className="text-2xl font-semibold text-white">{content.title}</Text>
      <Text className="mt-4 text-base text-neutral-300">{content.body}</Text>

      {content.next ? (
        <Link
          href={{ pathname: '/onboarding/[step]', params: { step: content.next } }}
          className="mt-8"
        >
          <Text className="text-base font-semibold text-white">Next</Text>
        </Link>
      ) : (
        <Link href="/(tabs)" className="mt-8">
          <Text className="text-base font-semibold text-white">Get started</Text>
        </Link>
      )}
    </View>
  );
}

