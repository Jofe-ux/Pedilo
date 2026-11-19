import { Suspense } from "react";
import { LegalDoc } from "@/components/legal-doc";

export const metadata = { title: "Política de privacidad — Pedilo" };

export default function PrivacyPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl space-y-3 p-8"><div className="skeleton h-12 w-2/3" /><div className="skeleton h-40" /></div>}>
      <LegalDoc slug="privacidad" />
    </Suspense>
  );
}
