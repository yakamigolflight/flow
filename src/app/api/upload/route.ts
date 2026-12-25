import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';

// The browser uploads straight to Vercel Blob; this route only issues short-lived tokens, limited to the user's own folder.
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
  try {
    const json = await handleUpload({
      body: (await req.json()) as HandleUploadBody,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(`photos/${user.id}/`) || pathname.includes('..')) throw new Error('ตำแหน่งไฟล์ไม่ถูกต้อง');
        return { allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp'], maximumSizeInBytes: 10 * 1024 * 1024, addRandomSuffix: true };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    console.error('upload token failed', e);
    return NextResponse.json({ error: e instanceof Error ? e.message : 'upload failed' }, { status: 400 });
  }
}
