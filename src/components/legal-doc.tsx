import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicClient } from "@/lib/supabase/public";
import { Logo } from "@/components/logo";
import { LegalContent } from "@/components/legal-content";

/** Página pública de un documento legal (se lee de la base de datos, así el admin puede editarlo). */
export async function LegalDoc({ slug }: { slug: "terminos" | "privacidad" }) {
  const { data } = await getPublicClient().from("legal_pages").select("title, content, updated_at").eq("slug", slug).maybeSingle();
  const other = slug === "terminos" ? { href: "/privacidad", label: "Política de privacidad" } : { href: "/terminos", label: "Términos y condiciones" };

  return (
    <div className="min-h-dvh">
      <header className="glass sticky top-0 z-30">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
          <Link href="/" aria-label="Ir al inicio"><Logo /></Link>
          <Link href="/" className="btn btn-ghost btn-sm"><ArrowLeft size={16} aria-hidden /> Inicio</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10">
        {data ? (
          <article>
            <h1 className="display text-4xl font-extrabold sm:text-5xl">{data.title}</h1>
            <p className="mt-2 text-sm text-ink-3">
              Última actualización: {new Date(data.updated_at).toLocaleDateString("es-BO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/La_Paz" })}
            </p>
            <div className="mt-6"><LegalContent content={data.content} /></div>
          </article>
        ) : (
          <p className="card p-6 text-center text-ink-2">Este documento aún no está disponible.</p>
        )}
        <nav className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6 text-sm font-semibold">
          <Link href={other.href} className="btn btn-soft btn-sm">{other.label}</Link>
        </nav>
      </main>
    </div>
  );
}
