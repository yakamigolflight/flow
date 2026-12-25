'use client';
import { Download, ImageOff, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Photos } from '@/hooks/use-photos';
import { downloadPhotos, fileUrl, message } from '@/lib/client';
import { PHOTO_DAYS, type PhotoItem, photoDaysLeft, WARN_DAYS } from '@/lib/flow';
import { cn } from '@/lib/utils';

/** A photo that opens full size, or a note that its 30 days are over. */
export function PhotoThumb({ path, label, className }: { path: string; label: string; className?: string }) {
  if (photoDaysLeft(path, Date.now()) <= 0) return <span className={cn('flex flex-col items-center justify-center gap-0.5 rounded-xl border border-slate-200 bg-slate-100 text-center text-[10px] leading-tight text-slate-600', className)}><ImageOff size={16} />ครบ {PHOTO_DAYS} วัน</span>;
  return <a href={fileUrl(path)} target="_blank" rel="noreferrer" aria-label={`เปิดรูปแนบของ ${label}`} className={cn('block', className)}><img src={fileUrl(path)} alt="รูปแนบ" loading="lazy" className="h-full w-full rounded-xl border border-slate-200 object-cover" /></a>;
}

export function DownloadButton({ items, photos, variant, children }: { items: PhotoItem[]; photos: Photos; variant?: 'primary' | 'secondary'; children: React.ReactNode }) {
  const [state, setState] = useState<{ busy: boolean; error: string }>({ busy: false, error: '' });
  async function run() {
    setState({ busy: true, error: '' });
    try { await downloadPhotos(items); photos.markSaved(items); setState({ busy: false, error: '' }); }
    catch (e) { setState({ busy: false, error: message(e) }); }
  }
  return <div><Button variant={variant} disabled={state.busy || !items.length} onClick={run}><Download size={16} />{state.busy ? 'กำลังเตรียมไฟล์…' : children}</Button>{state.error && <p role="alert" className="mt-1.5 text-[13px] text-red-700">{state.error}</p>}</div>;
}

export function ExpiryNotice({ photos, onView }: { photos: Photos; onView?: () => void }) {
  const { expiring } = photos;
  if (!expiring.length) return null;
  return <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-warning/40 bg-amber-50 p-4 sm:px-6">
    <div className="flex min-w-0 gap-3"><TriangleAlert size={20} className="mt-0.5 shrink-0 text-amber-700" /><div><p className="font-semibold text-slate-900">รูปแนบ {expiring.length} ไฟล์จะถูกลบภายใน {WARN_DAYS} วัน</p><p className="text-[13px] text-slate-600">ไฟล์แรกเหลือ {expiring[0].daysLeft} วัน ดาวน์โหลดเก็บไว้ก่อน ลบแล้วกู้คืนไม่ได้</p></div></div>
    <div className="flex flex-wrap gap-2">{onView && <Button variant="ghost" onClick={onView}>ดูรายการ</Button>}<DownloadButton items={expiring} photos={photos}>ดาวน์โหลดทั้งหมด</DownloadButton></div>
  </div>;
}
