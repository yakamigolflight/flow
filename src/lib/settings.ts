import { eq, sql } from 'drizzle-orm';
import { getDb, schema } from '@/db';

const r = schema.records;

/** App-wide switches. The AI is on until an admin turns it off. aiKey says whether the server has a key at all. */
export async function getSettings() {
  const [row] = await getDb().select().from(r).where(eq(r.idempotencyKey, 'settings')).limit(1);
  return { ai: row?.value.ai !== false, aiKey: !!process.env.OPENAI_API_KEY };
}
export type Settings = Awaited<ReturnType<typeof getSettings>>;

export async function saveSettings(value: { ai: boolean }) {
  await getDb().insert(r).values({ collection: 'bge_settings', value, idempotencyKey: 'settings' })
    .onConflictDoUpdate({ target: r.idempotencyKey, set: { value: sql`${r.value} || ${JSON.stringify(value)}::jsonb`, updatedAt: new Date() } });
  return getSettings();
}
