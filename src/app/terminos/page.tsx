import { Suspense } from "react";
import { LegalDoc } from "@/components/legal-doc";

export const metadata = { title: "Términos y condiciones — Pedilo" };

export default function TermsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl space-y-3 p-8"><div className="skeleton h-12 w-2/3" /><div className="skeleton h-40" /></div>}>
      <LegalDoc slug="terminos" />
    </Suspense>
  );
}
