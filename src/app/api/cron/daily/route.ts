import { NextResponse } from 'next/server';
import { DAY, PHOTO_DAYS } from '@/lib/flow';
import { purgePhotos } from '@/lib/purge';

// Vercel Cron calls this once a day (vercel.json) with CRON_SECRET as a bearer token.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const deleted = await purgePhotos(new Date(Date.now() - PHOTO_DAYS * DAY));
  console.log(`photo retention: deleted ${deleted}`);
  return NextResponse.json({ data: { deleted } });
}
