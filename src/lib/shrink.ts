import sharp from 'sharp';

/** OpenAI bills one unit per 32x32 px. 800,000 px is about 800 units, against about 1,900 for a stored 1600x1200 photo. */
export const AI_PIXELS = 800_000;

/** Smaller copy for the AI only; the stored photo is untouched. Limits the area, not the longest side, so a long narrow slip stays readable. */
export async function shrinkForAI(photo: Uint8Array): Promise<Buffer> {
  const { width, height } = await sharp(photo).metadata();
  const scale = Math.min(1, Math.sqrt(AI_PIXELS / (width * height)));
  return sharp(photo).resize(Math.max(1, Math.floor(width * scale))).jpeg({ quality: 82 }).toBuffer();
}
