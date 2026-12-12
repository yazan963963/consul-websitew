'use client';
import {usePathname} from 'next/navigation';
export default function AccountError({reset}:{reset:()=>void}){
  const ar=usePathname().startsWith('/ar');
  return <div role="alert" className="p-6"><h1 className="text-2xl">{ar?'تعذّر فتح الحساب مؤقتاً':'Account temporarily unavailable'}</h1><p className="my-4">{ar?'بياناتك محفوظة. حاول مرة أخرى لاحقاً.':'Please try again shortly.'}</p><button onClick={reset} className="rounded-xl border border-(--color-gold) px-5 py-3">{ar?'إعادة المحاولة':'Try again'}</button></div>;
}
