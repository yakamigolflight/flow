'use client';
import { useState } from 'react';
import { type Doc, listPhotos, type PhotoItem, type PublicUser, WARN_DAYS } from '@/lib/flow';

const KEY = 'bgeflow-downloaded';
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

/** Every photo still kept, soonest to be deleted first, and those this person should save now. Downloads are remembered on this device. */
export function usePhotos(docs: Doc[] | null, me: PublicUser) {
  const [saved, setSaved] = useState<string[]>(() => (typeof window === 'undefined' ? [] : read()));
  const photos = listPhotos(docs ?? [], Date.now());
  // Reminders go to whoever attached the photo, and to accounting and admins, who keep the records.
  const keeper = me.role === 'accounting' || me.role === 'admin';
  const expiring = photos.filter((p) => p.daysLeft <= WARN_DAYS && (keeper || p.doc.creatorId === me.id) && !saved.includes(p.path));
  const markSaved = (items: PhotoItem[]) => {
    const kept = new Set(photos.map((p) => p.path));
    const next = [...new Set([...read(), ...items.map((p) => p.path)])].filter((p) => kept.has(p));
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: the reminder just stays */ }
  };
  return { photos, expiring, saved, markSaved };
}
export type Photos = ReturnType<typeof usePhotos>;
