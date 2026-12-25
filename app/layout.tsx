import type { Metadata, Viewport } from 'next';
import { Kanit } from 'next/font/google';
import './globals.css';

const kanit = Kanit({ subsets: ['thai', 'latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-kanit', display: 'swap' });

export const metadata: Metadata = {
  title: 'BGEFlow | เบิกจ่ายและอนุมัติ',
  description: 'ระบบเบิกค่าใช้จ่าย สั่งซื้อวัสดุ และตัดงานผู้รับเหมา',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2864ED' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="th" className={kanit.variable}><body className="font-sans antialiased">{children}</body></html>;
}
