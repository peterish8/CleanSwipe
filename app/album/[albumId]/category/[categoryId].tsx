import { useLocalSearchParams, Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function AlbumCategoryScreen() {
  const { albumId, categoryId } = useLocalSearchParams<{
    albumId: string;
    categoryId: string;
  }>();

  return (
    <View className="flex-1 bg-white px-4 pt-6 dark:bg-black">
      <Text className="text-xl font-semibold text-black dark:text-white">
        {categoryId} in {albumId}
      </Text>
      <Text className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Grid of photos for this album + category will appear here, with multi-select and batch
        actions.
      </Text>

      <View className="mt-6 rounded-xl border border-dashed border-neutral-300 px-4 py-6 dark:border-neutral-700">
        <Text className="text-sm text-neutral-500 dark:text-neutral-400">
          You can also clean this category with swipes:
        </Text>
        <Link
          href={{
            pathname: '/swipe',
            params: { albumId: String(albumId), categoryId: String(categoryId) },
          }}
          className="mt-3"
        >
          <Text className="text-base font-semibold text-neutral-800 dark:text-neutral-100">
            Open swipe deck
          </Text>
        </Link>
      </View>
    </View>
  );
}

