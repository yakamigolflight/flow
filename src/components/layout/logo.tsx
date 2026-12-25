import Image from 'next/image';
import logo from '../../../public/bge-logo.png';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return <span className={cn('flex h-12 w-10 shrink-0 items-center justify-center rounded-xl bg-white/90 p-1', className)}><Image src={logo} alt="BGE" priority sizes="120px" className="h-full w-full object-contain" /></span>;
}
