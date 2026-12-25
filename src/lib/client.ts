import { upload } from '@vercel/blob/client';
import type { PhotoItem } from './flow';

export async function post<T = any>(url: string, body: unknown = {}): Promise<T> {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    .catch(() => { throw new Error('เชื่อมต่อระบบไม่สำเร็จ กรุณาลองอีกครั้ง'); });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith('/api/auth/')) window.location.reload(); // session ended: the page shows the login form
  if (!res.ok || json.error) throw new Error(json.error || 'เชื่อมต่อระบบไม่สำเร็จ');
  return json.data;
}
export const api = <T = any>(action: string, args: object = {}) => post<T>('/api/actions', { action, args });
export const message = (e: unknown) => (e instanceof Error ? e.message : 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง');

export const fileUrl = (path: string) => `/api/files?path=${encodeURIComponent(path)}`;

/** Phone photos are 5-10MB: downscale to a 1600px JPEG, then upload straight to private Blob storage. Returns the file's path. */
export async function uploadPhoto(file: File, userId: string): Promise<string> {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('ไฟล์นี้ไม่ใช่รูปภาพที่รองรับ'); });
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.82));
  if (!blob) throw new Error('ย่อรูปไม่สำเร็จ');
  const saved = await upload(`photos/${userId}/${Date.now()}.jpg`, blob, { access: 'private', handleUploadUrl: '/api/upload', contentType: 'image/jpeg' });
  return saved.pathname;
}

/** Save photos to the device: a single one as a JPEG, several as one zip. Fails as a whole if any file is missing, so nothing is silently left out. */
export async function downloadPhotos(items: PhotoItem[]) {
  const files: Record<string, Uint8Array> = {};
  for (let i = 0; i < items.length; i += 6) {
    await Promise.all(items.slice(i, i + 6).map(async (p) => {
      const res = await fetch(fileUrl(p.path)).catch(() => null);
      if (!res?.ok) throw new Error(`โหลดรูปของ ${p.doc.docNo} ไม่สำเร็จ กรุณาลองอีกครั้ง`);
      files[p.fileName] = new Uint8Array(await res.arrayBuffer());
    }));
  }
  const { zipSync } = await import('fflate');
  const one = items.length === 1;
  const data = one ? files[items[0].fileName] : zipSync(files, { level: 0 }); // JPEGs don't compress further
  const url = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type: one ? 'image/jpeg' : 'application/zip' }));
  const a = document.createElement('a');
  a.href = url; a.download = one ? items[0].fileName : `bgeflow-photos-${new Date().toLocaleDateString('sv-SE')}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
