import AdminShell from "@/components/admin/AdminShell";
import type { Locale } from "@/i18n/config";
import { getAdminAccess } from "@/lib/auth";

export default async function AdminLayout({children,params}:{children:React.ReactNode;params:Promise<{locale:string}>}) {
  const {locale}=await params;
  const access=await getAdminAccess();

  // Keep redirects for unauthenticated admin pages outside the client shell.
  // Wrapping a server redirect in AdminShell caused Next.js 16 to surface the
  // redirect as a 500 response instead of sending visitors to the login page.
  if (!access) return children;

  return <AdminShell locale={locale as Locale} access={access}>{children}</AdminShell>;
}
