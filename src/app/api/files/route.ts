import { get } from '@vercel/blob';
import { getSessionUser } from '@/lib/auth';

/** Receipts live in a private Blob store: they are only readable here, by signed-in users (requesters: only their own). */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return new Response('กรุณาเข้าสู่ระบบ', { status: 401 });
  const path = new URL(req.url).searchParams.get('path') || '';
  const folder = user.role === 'requester' ? `photos/${user.id}/` : 'photos/';
  if (!path.startsWith(folder) || path.includes('..')) return new Response('ไม่พบไฟล์', { status: 404 });
  const file = await get(path, { access: 'private' });
  if (!file || file.statusCode !== 200) return new Response('ไม่พบไฟล์', { status: 404 });
  return new Response(file.stream, { headers: { 'Content-Type': file.blob.contentType, 'Content-Disposition': 'inline', 'Cache-Control': 'private, max-age=3600' } });
}
