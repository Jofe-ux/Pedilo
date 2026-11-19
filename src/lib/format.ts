export function formatBs(amount: number): string {
  return `Bs ${amount.toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

type MessageItem = { name: string; quantity: number; unitPrice: number };

// Mensaje ordenado que le llega al vendedor por WhatsApp.
export function buildWhatsAppUrl(args: {
  whatsapp: string;
  orderNumber: number;
  customerName: string;
  items: MessageItem[];
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  deliveryFee: number;
  deliveryType: "pickup" | "delivery";
  deliveryAddress?: string | null;
  total: number;
  note?: string | null;
}): string {
  const lines = [
    `Hola, soy ${args.customerName}.`,
    `*Pedido #${args.orderNumber}*`,
    "",
    ...args.items.map((i) => `• ${i.quantity} x ${i.name} — ${formatBs(i.unitPrice * i.quantity)}`),
    "",
  ];
  if (args.discount > 0 || args.deliveryFee > 0) lines.push(`Subtotal: ${formatBs(args.subtotal)}`);
  if (args.discount > 0) lines.push(`Cupón ${args.couponCode ?? ""}: -${formatBs(args.discount)}`);
  if (args.deliveryFee > 0) lines.push(`Envío: +${formatBs(args.deliveryFee)}`);
  lines.push(`*Total: ${formatBs(args.total)}*`, "");
  lines.push(
    args.deliveryType === "delivery"
      ? `📍 Envío a domicilio: ${args.deliveryAddress ?? ""}`
      : "🏪 Recojo en el local",
  );
  if (args.note) lines.push("", `Nota: ${args.note}`);
  return `https://wa.me/${args.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
}
