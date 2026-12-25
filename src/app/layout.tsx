import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Sans_Thai } from 'next/font/google';
import '@/styles/globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const notoThai = Noto_Sans_Thai({ subsets: ['thai'], variable: '--font-noto-thai', display: 'swap' });

export const metadata: Metadata = {
  title: 'BGEFlow | เบิกจ่ายและอนุมัติ',
  description: 'ระบบเบิกค่าใช้จ่าย สั่งซื้อวัสดุ และตัดงานผู้รับเหมา',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#120a2b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="th" className={`${inter.variable} ${notoThai.variable}`}><body className="font-sans antialiased"><div className="scene" aria-hidden><i /><i /><i /><i /><i /></div>{children}</body></html>;
}
