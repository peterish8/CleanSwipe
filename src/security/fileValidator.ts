import * as FileSystem from 'expo-file-system';

export async function validateURI(uri: string): Promise<boolean> {
  if (!uri) return false;
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists || info.size == null) {
      return false;
    }
    return info.size > 0;
  } catch {
    return false;
  }
}

