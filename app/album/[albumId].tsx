import { useLocalSearchParams, Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function AlbumDetailScreen() {
  const { albumId } = useLocalSearchParams<{ albumId: string }>();

  return (
    <View className="flex-1 bg-white px-4 pt-6 dark:bg-black">
      <Text className="text-xl font-semibold text-black dark:text-white">
        Album: {albumId}
      </Text>
      <Text className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Category breakdown for this album will appear here.
      </Text>

      <View className="mt-6 rounded-xl border border-dashed border-neutral-300 px-4 py-6 dark:border-neutral-700">
        <Text className="text-sm text-neutral-500 dark:text-neutral-400">
          For now, open a sample category grid:
        </Text>
        <Link href={`/album/${albumId}/category/sample-category`} className="mt-3">
          <Text className="text-base font-semibold text-neutral-800 dark:text-neutral-100">
            Open sample category
          </Text>
        </Link>
      </View>
    </View>
  );
}

