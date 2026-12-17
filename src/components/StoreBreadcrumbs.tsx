import Link from 'next/link';
import {ChevronLeft} from 'lucide-react';
import type {Locale} from '@/i18n/config';

export default function StoreBreadcrumbs({locale,items}:{locale:Locale;items:{label:string;href?:string}[]}){
  const ar=locale==='ar';
  const crumbs=[{label:ar?'الرئيسية':'Home',href:'/'+locale},...items];
  return <nav aria-label={ar?'مسار الصفحة':'Breadcrumb'}>
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-6 text-(--color-bone)">
      {crumbs.map(({label,href},i)=><li key={i} className="inline-flex items-center gap-2">
        {i>0&&<ChevronLeft size={12} aria-hidden="true" className="shrink-0 text-(--color-smoke) ltr:rotate-180"/>}
        {href?<Link href={href} className="hover:text-(--color-gold) hover:underline underline-offset-4">{label}</Link>:<span aria-current="page" className="text-(--color-ivory)">{label}</span>}
      </li>)}
    </ol>
  </nav>;
}
