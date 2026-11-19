import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldCheck } from "lucide-react";
import { getServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { SignOutButton } from "../panel/_components/sign-out";
import { AdminNav } from "./_components/admin-nav";

async function Gate({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await getServerClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");
  const [{ data: isAdmin }, { count }, { count: newMessages }] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.from("subscription_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("feedback").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);
  if (isAdmin !== true) redirect("/panel");

  return (
    <div className="min-h-dvh pb-12">
      <header className="glass sticky top-0 z-30">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="badge badge-brand"><ShieldCheck size={13} aria-hidden /> Administración</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm font-semibold text-ink-2 sm:inline">{user.name ?? user.email}</span>
            <SignOutButton />
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-2"><AdminNav pending={count ?? 0} messages={newMessages ?? 0} /></div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="p-6"><div className="skeleton mx-auto h-40 max-w-5xl" /></div>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
