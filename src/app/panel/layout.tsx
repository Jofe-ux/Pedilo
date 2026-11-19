import { Suspense } from "react";
import Link from "next/link";
import { Crown, ExternalLink } from "lucide-react";
import { getContext } from "@/lib/panel";
import { SITE_HOST } from "@/lib/site";
import { Logo } from "@/components/logo";
import { StoreAvatar } from "@/components/store-avatar";
import { StoreForm } from "./_components/store-form";
import { SignOutButton } from "./_components/sign-out";
import { PanelNav } from "./_components/panel-nav";
import { CopyLinkButton } from "./_components/copy-link-button";
import { AccountMenu } from "./_components/account-menu";

async function Shell({ children }: { children: React.ReactNode }) {
  const { user, store, plan, supabase } = await getContext();
  // Respuestas tuyas (del admin) que el vendedor aún no leyó.
  const { count: unseen } = store
    ? await supabase.from("feedback").select("id", { count: "exact", head: true }).eq("reply_seen", false)
    : { count: 0 };

  // Primer ingreso: crear la tienda antes de ver el panel.
  if (!store) {
    return (
      <div className="min-h-dvh">
        <header className="glass sticky top-0 z-30">
          <div className="mx-auto flex max-w-xl items-center justify-between px-5 py-3">
            <Logo />
            <SignOutButton />
          </div>
        </header>
        <main className="mx-auto max-w-xl px-5 py-8">
          <h1 className="display text-4xl font-extrabold">Crea tu tienda</h1>
          <p className="mb-6 mt-1 text-ink-2">Solo 3 datos: nombre, link y tu WhatsApp. Después agregas tus productos.</p>
          <div className="card p-5"><StoreForm userId={user.id} /></div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-28 md:pb-12">
      <header className="glass sticky top-0 z-30">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <StoreAvatar name={store.name} logoUrl={store.logo_url} className="size-10 rounded-xl text-lg" />
            <div className="min-w-0">
              <p className="display truncate text-lg font-extrabold leading-tight">{store.name}</p>
              <a href={`/${store.slug}`} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-brand">
                {SITE_HOST}/{store.slug} <ExternalLink size={12} aria-hidden />
              </a>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/panel/plan" className={`badge ${plan === "pro" ? "badge-brand" : "badge-mute"} !px-3 !py-1.5 hover:brightness-95`}>
              <Crown size={13} aria-hidden /> {plan === "pro" ? "Pro" : "Gratis"}
            </Link>
            <CopyLinkButton slug={store.slug} />
            <AccountMenu storeName={store.name} logoUrl={store.logo_url} unseenReplies={unseen ?? 0} />
          </div>
        </div>
        <div className="mx-auto hidden max-w-3xl px-4 pb-2 md:block"><PanelNav variant="top" /></div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5">{children}</main>

      <div className="fixed inset-x-3 bottom-3 z-20 md:hidden">
        <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface/95 shadow-[0_18px_40px_-14px_rgba(17,17,43,.45)] backdrop-blur">
          <PanelNav variant="bottom" />
        </div>
      </div>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="min-h-dvh">
      <div className="glass h-[60px]" />
      <div className="mx-auto max-w-3xl space-y-3 px-4 py-5">
        <div className="skeleton h-40" />
        <div className="grid grid-cols-2 gap-3"><div className="skeleton h-24" /><div className="skeleton h-24" /></div>
        <div className="skeleton h-40" />
      </div>
    </div>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
