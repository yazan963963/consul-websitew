import Link from 'next/link';
import {loginCustomer,registerCustomer} from '@/lib/customer-actions';

export default function CustomerAuthForm({locale,register=false,error,registered=false}:{locale:string;register?:boolean;error?:string;registered?:boolean}){
  const ar=locale==='ar';
  const input='mt-2 w-full rounded-xl border border-(--color-line) bg-(--color-ink) px-4 py-3 text-(--color-ivory)';
  const fields=register?[
    ['business_name',ar?'اسم المنشأة':'Business name',160],['contact_name',ar?'اسم المسؤول':'Contact name',160],['phone',ar?'رقم التواصل':'Phone',25],['city',ar?'المدينة':'City',120],
  ] as const:[];
  return <div className="mx-auto max-w-xl"><p className="text-xs uppercase tracking-[.2em] text-(--color-gold)">CONSUL / WHOLESALE</p><h1 className="mt-3 text-3xl font-bold">{register?(ar?'طلب حساب جملة':'Apply for a wholesale account'):(ar?'دخول العملاء':'Customer sign in')}</h1><p className="mt-3 text-sm leading-7 text-(--color-bone)">{ar?'حساب العملاء مستقل عن لوحة الإدارة. تراجع الإدارة طلبات التسجيل قبل اعتماد حسابات الجملة.':'Customer accounts are separate from administration. Wholesale applications require manual approval.'}</p>
    {registered&&<p role="status" className="mt-5 rounded-xl border border-(--color-gold)/40 p-4 text-sm">{ar?'إذا كان البريد مؤهلاً للتسجيل، ستصلك رسالة تأكيد. أكّد بريدك ثم سجّل الدخول.':'If this email is eligible, a confirmation email will arrive. Confirm your email, then sign in.'}</p>}
    {error&&<p role="alert" className="mt-5 rounded-xl border border-red-400/40 p-4 text-sm">{error==='service'?(ar?'الخدمة غير متاحة حالياً. حاول لاحقاً.':'Service unavailable. Please try later.'):error==='rate'?(ar?'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.':'Too many attempts. Please wait and retry.'):register?(ar?'راجع البيانات وتطابق كلمة المرور؛ يلزم 12 حرفاً على الأقل والموافقة على إرسال الطلب.':'Check your details, matching passwords (at least 12 characters), and consent.'):ar?'تعذّر الدخول. راجع البريد وكلمة المرور وتأكيد البريد.':'Unable to sign in. Check your email, password and email confirmation.'}</p>}
    <form action={(register?registerCustomer:loginCustomer).bind(null,locale)} className="mt-7 space-y-5">
      {fields.map(([name,label,max])=><label key={name} className="block text-sm">{label}<input className={input} name={name} required minLength={name==='phone'?7:2} maxLength={max} type={name==='phone'?'tel':'text'} autoComplete={name==='business_name'?'organization':name==='contact_name'?'name':name==='phone'?'tel':'address-level2'}/></label>)}
      <label className="block text-sm">{ar?'البريد الإلكتروني':'Email'}<input name="email" type="email" dir="ltr" autoComplete="email" required maxLength={254} className={input}/></label>
      <label className="block text-sm">{ar?'كلمة المرور':'Password'}<input name="password" type="password" autoComplete={register?'new-password':'current-password'} required minLength={register?12:1} maxLength={128} className={input}/></label>
      {register&&<><label className="block text-sm">{ar?'تأكيد كلمة المرور':'Confirm password'}<input name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className={input}/></label><label className="flex items-start gap-3 text-sm leading-6"><input type="checkbox" name="previewConsent" required className="mt-1 accent-(--color-gold)"/>{ar?'أوافق على إرسال بيانات منشأتي لإدارة CONSUL لمراجعة طلب حساب الجملة.':'I agree to send my business details to CONSUL to review my wholesale application.'}</label></>}
      <button className="w-full rounded-xl bg-(--color-gold) px-5 py-3 font-bold text-(--color-ink)">{register?(ar?'إرسال طلب التسجيل':'Submit application'):(ar?'دخول':'Sign in')}</button>
    </form><Link className="mt-6 block text-sm text-(--color-gold) underline underline-offset-4" href={`/${locale}/account/${register?'login':'register'}`}>{register?(ar?'لديك حساب؟ سجّل الدخول':'Already registered? Sign in'):(ar?'عميل جديد؟ اطلب حساب جملة':'New customer? Apply for an account')}</Link>
  </div>;
}
