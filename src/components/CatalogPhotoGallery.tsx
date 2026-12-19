'use client';

import { useId, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { catalogCover } from '@/lib/public-catalog';

export default function CatalogPhotoGallery({ images, title, locale }: { images: string[]; title: string; locale: string }) {
  const photos = [...new Set(images.filter(url => url.trim()))];
  const ar = locale === 'ar';
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [failedCover, setFailedCover] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const label = useId();
  const Prev = ar ? ChevronRight : ChevronLeft;
  const Next = ar ? ChevronLeft : ChevronRight;
  if (!photos.length) return null;
  const cover = photos[0];
  const optimizedCover = catalogCover({ coverUrl: cover });

  function move(step: number) {
    setIndex(previous => Math.min(Math.max(previous + step, 0), photos.length - 1));
  }

  return <>
    <button ref={trigger} type="button" onClick={() => {
      setIndex(0);
      dialog.current?.showModal();
      setOpen(true);
    }} aria-label={`${ar ? 'تكبير صور' : 'Enlarge photos of'} ${title}`} className="relative block aspect-[16/10] w-full bg-[#f5f3ef]">
      {optimizedCover !== '/brand/consul-logo-transparent.png' && failedCover !== cover ? (
        <Image src={optimizedCover} alt="" fill loading="lazy" onError={() => setFailedCover(cover)} sizes="(max-width: 639px) 92vw, (max-width: 819px) 90vw, 768px" className="object-contain p-2 sm:p-4" />
      ) : (
        // Keep existing image sources that aren't supported by the image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-2 sm:p-4" />
      )}
      <span aria-hidden="true" className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 rounded-full border border-[#efcb94]/45 bg-[#151515] px-3 py-2 text-xs text-[#efcb94]"><Maximize2 size={15} />{photos.length > 1 ? photos.length : null}</span>
    </button>
    <dialog ref={dialog} aria-labelledby={label} onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); }} onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(event.key === (ar ? 'ArrowLeft' : 'ArrowRight') ? 1 : -1);
      }
    }} className="catalog-edition m-auto max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-4xl overflow-auto rounded-2xl border border-(--color-line) bg-(--color-ink) p-3 text-(--color-ivory) backdrop:bg-black/75 sm:p-5">
      <header className="mb-2 flex items-center justify-between gap-3">
        <h3 id={label} className="text-sm font-medium" dir="auto">{title}</h3>
        <button type="button" onClick={() => dialog.current?.close()} aria-label={ar ? 'إغلاق الصور' : 'Close photos'} className="grid size-11 shrink-0 place-items-center rounded-xl border border-(--color-line)"><X size={20}/></button>
      </header>
      {open && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photos[Math.min(index, photos.length - 1)]} alt={`${title} — ${index + 1}`} decoding="async" className="max-h-[68dvh] w-full rounded-lg bg-[#f5f3ef] object-contain" />
      )}
      {photos.length > 1 && <div className="mt-3 flex items-center justify-center gap-4">
        <button type="button" disabled={!index} onClick={() => move(-1)} aria-label={ar ? 'الصورة السابقة' : 'Previous image'} className="grid size-11 place-items-center rounded-xl border border-(--color-line) disabled:opacity-30"><Prev size={20}/></button>
        <span role="status" className="text-sm">{ar ? `${index + 1} من ${photos.length}` : `${index + 1} of ${photos.length}`}</span>
        <button type="button" disabled={index >= photos.length - 1} onClick={() => move(1)} aria-label={ar ? 'الصورة التالية' : 'Next image'} className="grid size-11 place-items-center rounded-xl border border-(--color-line) disabled:opacity-30"><Next size={20}/></button>
      </div>}
    </dialog>
  </>;
}
