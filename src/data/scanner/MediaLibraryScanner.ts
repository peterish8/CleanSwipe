import * as MediaLibrary from 'expo-media-library';
import type { Album } from '../../domain/models/Album';
import type { Photo } from '../../domain/models/Photo';
import { validateURI } from '../../security/fileValidator';

export interface ScanOptions {
  pageSize?: number;
}

export class MediaLibraryScanner {
  constructor(private readonly options: ScanOptions = {}) {}

  async fetchAllAlbums(): Promise<Album[]> {
    const mediaAlbums = await MediaLibrary.getAlbumsAsync({
      includeSmartAlbums: true,
    });

    const albums: Album[] = mediaAlbums.map((a) => ({
      id: a.id,
      name: a.title ?? 'Unknown',
      sourceId: a.id,
      type: a.isSmartAlbum ? 'system' : 'custom',
      coverPhotoUri: null,
      photoCount: a.assetCount ?? 0,
      lastScannedAt: null,
    }));

    return albums;
  }

  async fetchPhotosForAlbum(album: Album): Promise<Photo[]> {
    const pageSize = this.options.pageSize ?? 200;
    const photos: Photo[] = [];
    let hasNextPage = true;
    let endCursor: string | undefined;

    while (hasNextPage) {
      const page = await MediaLibrary.getAssetsAsync({
        album: album.sourceId,
        mediaType: ['photo'],
        first: pageSize,
        after: endCursor,
        sortBy: [MediaLibrary.SortBy.creationTime],
      });

      for (const asset of page.assets) {
        const isValid = await validateURI(asset.uri);
        if (!isValid) continue;

        const createdAt = asset.creationTime
          ? new Date(asset.creationTime).toISOString()
          : new Date().toISOString();

        const photo: Photo = {
          id: asset.id,
          uri: asset.uri,
          albumId: album.id,
          fileName: asset.filename ?? asset.uri.split('/').pop() ?? asset.id,
          createdAt,
          width: asset.width ?? 0,
          height: asset.height ?? 0,
          sizeBytes: asset.fileSize ?? 0,
          isScreenshot: this.isLikelyScreenshot(album, asset),
          hash: null,
          blurScore: null,
          isDeleted: false,
          isArchived: false,
          isImportant: false,
          isNew: true,
        };

        photos.push(photo);
      }

      hasNextPage = page.hasNextPage;
      endCursor = page.endCursor ?? undefined;
    }

    return photos;
  }

  private isLikelyScreenshot(
    album: Album,
    asset: MediaLibrary.Asset,
  ): boolean {
    const name = (album.name || '').toLowerCase();
    const filename = (asset.filename || '').toLowerCase();

    if (name.includes('screenshot') || name.includes('screen shot')) {
      return true;
    }

    if (filename.startsWith('screenshot') || filename.includes('screencap')) {
      return true;
    }

    return false;
  }
}

