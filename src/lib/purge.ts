import { del, list } from '@vercel/blob';

/** Delete photos uploaded before the given time. Goes by Blob's own upload time, and also catches photos from forms that were never saved. */
export async function purgePhotos(before: Date, prefix = 'photos/') {
  let cursor: string | undefined, deleted = 0;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    const old = page.blobs.filter((b) => b.uploadedAt < before).map((b) => b.url);
    if (old.length) await del(old);
    deleted += old.length;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return deleted;
}
