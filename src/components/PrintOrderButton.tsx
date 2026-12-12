'use client';
import {Printer} from 'lucide-react';
export default function PrintOrderButton({locale}:{locale:string}){
  return <button type="button" onClick={()=>window.print()} className="order-no-print inline-flex items-center gap-2 rounded-lg border border-(--color-gold)/40 px-4 py-2 text-sm text-(--color-gold)"><Printer size={16}/>{locale==='ar'?'طباعة الطلب / حفظ PDF':'Print request / Save PDF'}</button>;
}
