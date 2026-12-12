import type {Metadata} from 'next';
export const metadata:Metadata={robots:{index:false,follow:false}};
export default function AccountLayout({children}:{children:React.ReactNode}){
  return <main className="mx-auto min-h-[75vh] max-w-5xl px-5 pb-20 pt-40"><div className="rounded-3xl border border-(--color-line) bg-(--color-surface) p-6 sm:p-10">{children}</div></main>;
}
