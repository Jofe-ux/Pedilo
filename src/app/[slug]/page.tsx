import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicClient } from "@/lib/supabase/public";
import { PRODUCT_COLUMNS, STORE_COLUMNS, type Category, type Product, type Store } from "@/lib/types";
import { Storefront } from "./storefront";

async function load(slug: string) {
  const supabase = getPublicClient();
  const { data: store, error } = await supabase
    .from("stores")
    .select(STORE_COLUMNS)
    .eq("slug", slug)
    .maybeSingle<Store>();
  if (error) throw new Error(`No se pudo cargar la tienda: ${error.message}. ¿Ejecutaste las migraciones 0002 y 0003?`);
  if (!store) return null;
  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase.from("products").select(PRODUCT_COLUMNS).eq("store_id", store.id).eq("active", true).order("created_at"),
    supabase.from("categories").select("id, name, position").eq("store_id", store.id).order("position").order("created_at"),
  ]);
  return {
    store: { ...store, delivery_fee: Number(store.delivery_fee) },
    products: (products ?? []).map((p) => ({
      ...p,
      price: Number(p.price),
      compare_price: p.compare_price === null ? null : Number(p.compare_price),
    })) as Product[],
    categories: (categories ?? []) as Category[],
  };
}

// Título e ícono de la pestaña (y vista previa al compartir) con el logo de cada tienda.
export async function generateMetadata(props: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const data = await load(slug);
  if (!data) return { title: "Tienda no encontrada — Pedilo" };
  const { store } = data;
  return {
    title: store.name,
    description: store.description ?? `Haz tu pedido en ${store.name}`,
    icons: store.logo_url ? { icon: store.logo_url, apple: store.logo_url } : undefined,
    openGraph: { title: store.name, description: store.description ?? undefined, images: store.logo_url ? [store.logo_url] : undefined },
  };
}

// Datos por solicitud: viven dentro de <Suspense> para que el shell sea estático.
async function StoreContent({ params }: { params: PageProps<"/[slug]">["params"] }) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  return <Storefront store={data.store} products={data.products} categories={data.categories} />;
}

function StoreSkeleton() {
  return (
    <div className="min-h-dvh">
      <div className="glass h-[56px]" />
      <div className="h-32 bg-ink" />
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 px-4 py-6">
        <div className="skeleton h-56" /><div className="skeleton h-56" />
      </div>
    </div>
  );
}

export default function StorePage(props: PageProps<"/[slug]">) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <StoreContent params={props.params} />
    </Suspense>
  );
}
