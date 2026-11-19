import Link from "next/link";
import { ArrowRight, Check, Link2, MessageCircle, QrCode } from "lucide-react";
import { Logo } from "@/components/logo";

export default function Home() {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="glass sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link href="/login" className="btn btn-ghost btn-sm">Ingresar</Link>
            <Link href="/login?crear=1" className="btn btn-primary btn-sm">Crear tienda</Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 md:grid-cols-[1.05fr_0.95fr] md:pb-24 md:pt-20">
          <div aria-hidden className="pointer-events-none absolute -right-24 top-0 -z-10 size-[28rem] rounded-full bg-brand-soft blur-3xl" />
          <div className="rise">
            <h1 className="display text-[2.9rem] font-extrabold leading-[1.02] sm:text-6xl lg:text-7xl">
              Vende por WhatsApp.
              <span className="block text-brand">Sin perder la cuenta.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-ink-2">
              Dale a tus clientes un link con tu catálogo. Los pedidos te llegan ordenados al
              WhatsApp, cobras con tu QR y al cerrar el día sabes cuánto vendiste y cuánto te deben.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login?crear=1" className="btn btn-primary !min-h-14 px-7 text-base">
                Crear mi tienda gratis <ArrowRight size={18} aria-hidden />
              </Link>
              <span className="flex items-center gap-1.5 text-sm font-medium text-ink-2">
                <Check size={16} className="text-green" aria-hidden /> Sin tarjeta · lista en 2 minutos
              </span>
            </div>
          </div>

          {/* Vista previa (datos de ejemplo) */}
          <div className="rise relative mx-auto w-full max-w-[22rem]" style={{ animationDelay: "120ms" }}>
            <div className="rounded-[2.5rem] border-[10px] border-ink bg-bg p-3 shadow-[0_40px_80px_-30px_rgba(91,61,245,.55)]">
              <div className="rounded-[1.6rem] bg-surface p-4">
                <div className="flex items-center gap-3">
                  <span className="display flex size-11 items-center justify-center rounded-2xl bg-brand text-xl font-extrabold text-white">S</span>
                  <div>
                    <p className="display text-lg font-bold leading-tight">Salteñas Doña Rosa</p>
                    <p className="text-xs text-ink-2">Pide por WhatsApp</p>
                  </div>
                </div>
                <ul className="mt-4 space-y-2.5">
                  {[["Salteña de pollo", "7,00", "bg-amber-soft"], ["Api con pastel", "12,00", "bg-brand-soft"]].map(([n, p, c], i) => (
                    <li key={n} className="flex items-center gap-3 rounded-2xl border border-line p-2.5">
                      <span className={`size-12 rounded-xl ${c}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{n}</p>
                        <p className="display text-base font-bold">Bs {p}</p>
                      </div>
                      <span className={`display flex size-8 items-center justify-center rounded-full text-sm font-bold ${i === 0 ? "bg-brand text-white" : "bg-line text-ink-2"}`}>{i === 0 ? "3" : "+"}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-white">
                  <span className="text-sm font-semibold">Ver mi pedido (3)</span>
                  <span className="display text-lg font-bold">Bs 21,00</span>
                </div>
              </div>
            </div>

            <div className="absolute -left-6 bottom-10 w-60 rounded-2xl border border-line bg-surface p-3.5 shadow-[0_24px_48px_-20px_rgba(17,17,43,.45)]" style={{ animation: "float 6s ease-in-out infinite" }}>
              <p className="text-xs font-semibold text-ink-2">Pedido nuevo · ejemplo</p>
              <div className="mt-1 flex items-center justify-between">
                <p className="font-bold">María Pérez</p>
                <p className="display text-xl font-extrabold">Bs 33,00</p>
              </div>
              <span className="badge badge-green mt-1.5"><Check size={12} aria-hidden /> Pagado</span>
            </div>
          </div>
        </section>

        {/* Bento */}
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <h2 className="display max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">
            Todo en un solo lugar, pensado para tu celular.
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-6">
            <article className="card lift p-6 md:col-span-4">
              <h3 className="display text-2xl font-bold">Un link para tu tienda</h3>
              <p className="mt-1 max-w-md text-ink-2">Pégalo en tu estado, Facebook o Instagram. Tus clientes eligen y piden sin escribirte uno por uno.</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-2.5 font-semibold text-brand-ink"><Link2 size={18} aria-hidden /> pedilo.app/dona-rosa</span>
                <span className="flex size-12 items-center justify-center rounded-xl border border-line-strong text-ink-2"><QrCode size={24} aria-hidden /></span>
              </div>
            </article>

            <article className="card lift bg-ink p-6 text-white md:col-span-2">
              <h3 className="display text-2xl font-bold">Pedidos a tu WhatsApp</h3>
              <div className="mt-4 space-y-2 text-sm">
                <p className="w-fit max-w-full rounded-2xl rounded-tl-md bg-white/10 px-3 py-2">Pedido #12 · María<br />3 x Salteña de pollo<br />1 x Api con pastel</p>
                <p className="ml-auto w-fit rounded-2xl rounded-tr-md bg-lime px-3 py-2 font-semibold text-ink">Total Bs 33,00</p>
              </div>
            </article>

            <article className="card lift p-6 md:col-span-3">
              <h3 className="display text-2xl font-bold">Cobra con tu QR</h3>
              <p className="mt-1 text-ink-2">Sube la imagen del QR de tu banco. El cliente la ve al hacer su pedido y tú marcas “Pagado”.</p>
              <span className="badge badge-green mt-4"><Check size={12} aria-hidden /> Pagado · Bs 33,00</span>
            </article>

            <article className="card lift p-6 md:col-span-3">
              <h3 className="display text-2xl font-bold">Cierre del día</h3>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[["Ventas", "Bs 420", "bg-brand-soft text-brand-ink"], ["Cobrado", "Bs 380", "bg-green-soft text-green-ink"], ["Por cobrar", "Bs 40", "bg-amber-soft text-amber-ink"]].map(([k, v, c]) => (
                  <div key={k} className={`rounded-2xl px-2 py-3 ${c}`}>
                    <dt className="text-xs font-semibold">{k}</dt>
                    <dd className="display text-xl font-extrabold">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-xs text-ink-3">Cifras de ejemplo.</p>
            </article>
          </div>
        </section>

        {/* Cierre */}
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-14 text-center text-white sm:px-12">
            <div aria-hidden className="pointer-events-none absolute -left-10 -top-10 size-64 rounded-full bg-brand/60 blur-3xl" />
            <h2 className="display relative mx-auto max-w-xl text-3xl font-extrabold leading-tight sm:text-5xl">
              Tu primera venta ordenada empieza hoy.
            </h2>
            <Link href="/login?crear=1" className="btn btn-lime relative mt-7 !min-h-14 px-8 text-base">
              Crear mi tienda gratis <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-ink-2">
        <p><MessageCircle size={16} className="mr-1 inline text-brand" aria-hidden /> Pedilo · Hecho para vendedores de Bolivia</p>
        <p className="mt-2 flex justify-center gap-4 font-semibold">
          <Link href="/terminos" className="hover:text-brand hover:underline">Términos y condiciones</Link>
          <Link href="/privacidad" className="hover:text-brand hover:underline">Política de privacidad</Link>
        </p>
      </footer>
    </div>
  );
}
