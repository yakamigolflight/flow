'use client';
import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { findProjects, type ProjectChoice } from '@/lib/flow';

/** Type to search projects that were set up by an admin or used before. A name that is not in the list is accepted too. */
export function ProjectInput({ value, choices, onChange }: { value: string; choices: ProjectChoice[]; onChange: (v: string) => void }) {
  const id = useId(), list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const found = findProjects(choices, value), show = open && found.length > 0;
  useEffect(() => { if (show) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }); }, [active, show]);

  const toggle = (on: boolean) => { setOpen(on); setActive(-1); };
  const pick = (name: string) => { onChange(name); toggle(false); };
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      if (!show) toggle(true);
      else setActive(active < 0 && step < 0 ? found.length - 1 : (active + step + found.length) % found.length);
    } else if (show && e.key === 'Enter') { // must not send the form while choosing
      e.preventDefault();
      if (found[active]) pick(found[active].name); else toggle(false);
    } else if (show && e.key === 'Escape') toggle(false);
  }

  return <div className="relative min-w-0">
    <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-slate-700">สถานที่โครงการ</label>
    <div className="relative">
      <Input id={id} role="combobox" aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={show && active >= 0 ? `${id}-${active}` : undefined} autoComplete="off" maxLength={200}
        value={value} onChange={(e) => { onChange(e.target.value); toggle(true); }} onFocus={() => toggle(true)} onClick={() => setOpen(true)} onBlur={() => toggle(false)} onKeyDown={onKeyDown}
        placeholder="พิมพ์ค้นหา หรือใส่ชื่อโครงการใหม่" className="pr-11" />
      <ChevronDown size={18} aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
    </div>
    {/* preventDefault keeps the cursor in the box, so a tap is not lost to the blur */}
    {show && <ul ref={list} id={`${id}-list`} role="listbox" aria-label="สถานที่โครงการ" onMouseDown={(e) => e.preventDefault()} className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
      {found.map((p, i) => <li key={p.name} id={`${id}-${i}`} role="option" aria-selected={i === active} onClick={() => pick(p.name)} className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-[15px] text-slate-900 hover:bg-slate-100 ${i === active ? 'bg-slate-100' : ''}`}>
        <span className="min-w-0 [overflow-wrap:anywhere]">{p.name}</span>{p.used && <span className="shrink-0 text-[12px] text-slate-600">เคยเบิก</span>}
      </li>)}
    </ul>}
  </div>;
}
