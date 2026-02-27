import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function AlbumsScreen() {
  // Will later fetch real albums via backend hook (e.g. useAlbums()).
  return (
    <View className="flex-1 bg-white px-4 pt-6 dark:bg-black">
      <Text className="text-xl font-semibold text-black dark:text-white">Albums</Text>
      <Text className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Your device albums will appear here. Pick one to start cleaning.
      </Text>

      <View className="mt-6 rounded-xl border border-dashed border-neutral-300 px-4 py-6 dark:border-neutral-700">
        <Text className="text-sm text-neutral-500 dark:text-neutral-400">
          Backend is still wiring album data. For now, use this shortcut to a sample album:
        </Text>
        <Link href="/album/sample-album" className="mt-3">
          <Text className="text-base font-semibold text-neutral-800 dark:text-neutral-100">
            Open sample album
          </Text>
        </Link>
      </View>
    </View>
  );
}

