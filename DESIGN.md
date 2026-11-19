# Pedilo — sistema de diseño

Interfaz moderna, clara y de una sola paleta. Tema claro fijo (`color-scheme: light`). Fuente de verdad: `src/app/globals.css`. Los estilos propios viven en `@layer components` para que las utilidades de Tailwind (`pl-12`, `text-xl`…) siempre puedan sobrescribirlos.

## Color
| Rol | Token | Valor |
|---|---|---|
| Fondo / superficie | `--bg` / `--surface` | #f5f5fb / #ffffff |
| Tinta (texto) y secundarias | `--ink` `--ink-2` `--ink-3` | #11112b / #565676 / #7b7b99 |
| Líneas | `--line` `--line-strong` | #e8e8f3 / #d3d3e6 |
| Marca (acciones, foco, selección) | `--brand` `--brand-dark` `--brand-soft` | #5b3df5 / #4623e0 / #eeeaff |
| Acento | `--lime` | #d6f73c |
| Cobrado (éxito) | `--green` `--green-soft` `--green-ink` | #12a150 / #e3f7ec / #0a6b36 |
| Por cobrar (aviso) | `--amber` `--amber-soft` `--amber-ink` | #f59e0b / #fff3d6 / #85500a |
| Error / anulado | `--red` `--red-soft` `--red-ink` | #e5384b / #ffe9ec / #b4182b |

Reglas: violeta solo para acciones y estado activo; lima como acento sobre fondos oscuros (barra de progreso, contadores); verde = dinero cobrado, ámbar = por cobrar. Bloques oscuros (`--ink`) para el saldo del día y las cabeceras de la tienda pública.

## Tipografía
- **Geist** (cuerpo y controles), 16 px base; los campos usan 16 px para evitar el zoom de iOS.
- **Bricolage Grotesque** (`.display`): titulares, montos y números, con cifras tabulares.

## Componentes
`.btn` (`primary`, `dark`, `lime`, `soft`, `ghost`, `danger`, `sm`; mínimo 44 px, escala al presionar) · `.input`/`.label`/`.hint` · `.card` (radio 20 px, borde fino, sombra suave) · `.glass` (cabecera fija con desenfoque) · `.badge` (`green`, `amber`, `red`, `brand`, `mute`) · `.skeleton`, `.rise`, `.pop`, `.lift`.

## Movimiento
Entradas de 320–460 ms con desaceleración exponencial, siempre desde un estado legible. Los montos (`Money`) corren hasta su nuevo valor; la barra de cobro se anima; los pedidos cambian al instante (actualización optimista) con aviso `sonner`. `prefers-reduced-motion` desactiva todo.

## Navegación (panel)
Celular: barra inferior flotante de 3 pestañas. Escritorio: pestañas tipo píldora bajo la cabecera fija.
