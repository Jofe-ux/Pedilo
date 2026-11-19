# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Vendedores informales y dueños de tiendas de barrio en Bolivia (comida, ropa, productos varios) que reciben pedidos por WhatsApp y cobran por QR bancario. Usan sobre todo celular Android de gama media/baja con datos limitados, a veces de pie y con prisa; algunos también PC en el local. Sus clientes abren el link de la tienda desde WhatsApp en el celular. Confirmado: ambos perfiles (vendedor informal y tienda de barrio) por igual.

## Product Purpose
Pedilo da a cada vendedor un link de tienda con catálogo, recibe pedidos ordenados por WhatsApp, muestra el QR de cobro y lleva un libro de ventas diario con cierre. Éxito: el vendedor sabe cuánto vendió, cobró y le deben al final del día sin cuaderno ni capturas de pantalla.

## Positioning
No es un catálogo más: el pedido se guarda en un libro de ventas con cierre del día (ventas, cobrado, por cobrar) y se entrega a WhatsApp ya ordenado. Pensado para Bolivia (Bs, QR bancario, zona horaria La Paz).

## Operating Context
Pedidos y conversación en WhatsApp; cobro con imagen del QR del banco del vendedor; el vendedor confirma pagos a mano (no hay integración bancaria). Idioma: español. Moneda: Bs.

## Capabilities and Constraints
Next.js 16 + Supabase. Tienda pública `/{slug}` con carrito; panel con Hoy (pedidos, resumen, cierre), Productos (foto, precio, visible) y Mi tienda (datos, QR de cobro, link y QR del link). Fotos comprimidas en cliente. Sin API oficial de WhatsApp: se usa enlace `wa.me`. Plan gratis/pago aún no implementado. Dato móvil caro: mantener páginas livianas.

## Brand Commitments
El nombre "Pedilo" es fijo. Colores, logo y estilo visual: libres (confirmado).

## Evidence on Hand
Sin testimonios, clientes ni métricas reales: no inventarlos. Sin logo.

## Product Principles
1. Cada pantalla debe decir qué hacer a continuación, en lenguaje de vendedor, no de software.
2. El dinero (ventas, cobrado, por cobrar) siempre a la vista y sin ambigüedad.
3. Funcionar bien con una mano, en celular modesto y con datos limitados.
4. Confianza: el cliente final debe sentir que la tienda es seria y que su pedido llegó.

## Accessibility & Inclusion
Objetivos táctiles amplios, contraste alto legible a pleno sol, texto sin jerga, funciona con zoom de texto del sistema.
