import { expect, test } from 'bun:test';
import sharp from 'sharp';
import { AI_PIXELS, shrinkForAI } from './shrink';

test('large photos are cut to the pixel budget; long slips and small ones keep their size', async () => {
  const size = async (width: number, height: number) => {
    const m = await sharp(await shrinkForAI(await sharp({ create: { width, height, channels: 3, background: '#fff' } }).jpeg().toBuffer())).metadata();
    expect(m.width * m.height).toBeLessThanOrEqual(AI_PIXELS * 1.01);
    return [m.width, m.height, m.format];
  };
  expect(await size(1200, 1600)).toEqual([774, 1032, 'jpeg']);
  expect(await size(450, 1600)).toEqual([450, 1600, 'jpeg']);
  expect(await size(300, 200)).toEqual([300, 200, 'jpeg']);
});
