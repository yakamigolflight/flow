'use client';
import { DownloadButton, ExpiryNotice, PhotoThumb } from '@/components/cards/photo';
import { PageHeading } from '@/components/layout/page-heading';
import { Badge } from '@/components/ui/badge';
import { Card, Skeleton } from '@/components/ui/card';
import type { Photos } from '@/hooks/use-photos';
import { type Doc, PHOTO_DAYS, WARN_DAYS } from '@/lib/flow';

export function FilesView({ docs, photos, onOpen }: { docs: Doc[] | null; photos: Photos; onOpen: (d: Doc) => void }) {
  return <>
    <PageHeading title="ไฟล์แนบ" sub={`เก็บไว้ ${PHOTO_DAYS} วันนับจากวันที่แนบ แล้วระบบจะลบอัตโนมัติ`}>{photos.photos.length > 0 && <DownloadButton variant="secondary" items={photos.photos} photos={photos}>ทั้งหมด</DownloadButton>}</PageHeading>
    <ExpiryNotice photos={photos} />
    {!docs ? <Skeleton className="h-40" /> : !photos.photos.length ? <Card className="text-center text-[14px] text-slate-500">ไม่มีไฟล์แนบที่เก็บอยู่</Card>
      : <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{photos.photos.map((p) => <li key={p.path}><Card className="flex h-full items-center gap-4 p-4 sm:p-4">
        <PhotoThumb path={p.path} label={p.name} className="h-20 w-20 shrink-0" />
        <div className="min-w-0 flex-1"><p className="line-clamp-2 font-medium text-slate-900 [overflow-wrap:anywhere]">{p.name}</p><button onClick={() => onOpen(p.doc)} className="min-h-8 text-[13px] font-semibold text-primary-dark hover:underline">{p.doc.docNo}</button>
          <p className="flex flex-wrap gap-1.5"><Badge className={p.daysLeft <= WARN_DAYS ? 'bg-warning/15 text-amber-800' : ''}>เหลือ {p.daysLeft} วัน</Badge>{photos.saved.includes(p.path) && <Badge className="bg-success/12 text-green-800">โหลดแล้ว</Badge>}</p></div>
      </Card></li>)}</ul>}
  </>;
}
