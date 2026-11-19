import type { MetadataRoute } from "next";

// Permite "instalar" Pedilo en el celular como una app (y recibir avisos de pedidos).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pedilo",
    short_name: "Pedilo",
    description: "Tu tienda en un link: catálogo, pedidos por WhatsApp y libro de ventas.",
    start_url: "/panel",
    display: "standalone",
    background_color: "#f5f5fb",
    theme_color: "#5b3df5",
    icons: [{ src: "/logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
