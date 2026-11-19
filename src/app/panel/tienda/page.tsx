import { getContext } from "@/lib/panel";
import { StoreForm } from "../_components/store-form";
import { StoreSettings } from "../_components/store-settings";
import { ShareLink } from "../_components/share-link";

export const instant = false;

export default async function StorePage() {
  const { user, store } = await getContext();
  if (!store) return null;
  return (
    <div className="space-y-6">
      <h1 className="display text-4xl font-extrabold">Mi tienda</h1>
      <ShareLink slug={store.slug} storeName={store.name} />
      <section className="card p-5">
        <h2 className="display mb-4 text-2xl font-extrabold">Datos de la tienda</h2>
        <StoreForm userId={user.id} store={store} />
      </section>
      <section className="card p-5">
        <h2 className="display mb-4 text-2xl font-extrabold">Horario, entregas y avisos</h2>
        <StoreSettings store={store} />
      </section>
    </div>
  );
}
