import type { Metadata, Viewport } from "next";
import { Geist, Bricolage_Grotesque } from "next/font/google";
import { Toaster } from "sonner";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { ConfirmProvider } from "@/components/confirm";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const body = Geist({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
  title: "Pedilo — tu tienda en un link",
  description: "Catálogo, pedidos ordenados por WhatsApp, QR de cobro y cierre de ventas del día.",
  applicationName: "Pedilo",
  icons: { icon: "/logo.svg", apple: "/logo.svg" },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#5b3df5" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-dvh">
        <ConfirmProvider>{children}</ConfirmProvider>
        <Toaster
          position="top-center"
          richColors
          closeButton
          gap={10}
          icons={{
            success: <CheckCircle2 size={22} />,
            error: <XCircle size={22} />,
            warning: <AlertTriangle size={22} />,
            info: <Info size={22} />,
          }}
          style={
            {
              "--success-bg": "#e3f7ec", "--success-text": "#0a6b36", "--success-border": "#b5e6c9",
              "--error-bg": "#ffe9ec", "--error-text": "#b4182b", "--error-border": "#ffc2ca",
              "--warning-bg": "#fff3d6", "--warning-text": "#85500a", "--warning-border": "#fadf9a",
              "--info-bg": "#eeeaff", "--info-text": "#3a21c0", "--info-border": "#d6cdff",
              "--normal-bg": "#ffffff", "--normal-text": "#11112b", "--normal-border": "#e8e8f3",
              "--border-radius": "18px",
            } as React.CSSProperties
          }
          toastOptions={{
            style: { fontFamily: "var(--font-body)", fontWeight: 600, boxShadow: "0 18px 40px -16px rgba(17,17,43,.4)", padding: "14px 16px" },
            classNames: { actionButton: "!bg-ink !text-white !rounded-xl !font-bold !px-3 !h-8", cancelButton: "!rounded-xl" },
          }}
        />
      </body>
    </html>
  );
}
