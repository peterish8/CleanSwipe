import { Redirect } from 'expo-router';

export default function RootIndexRedirect() {
  // Redirect root path to the main tabs navigator.
  return <Redirect href="/(tabs)" />;
}

