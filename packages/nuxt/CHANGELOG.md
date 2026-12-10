# Changelog

## 0.2.0

- `<RequiplyLocation>` and the `embed.location` option: for a business with several pickup locations, the widgets offer "Any location" or one location next to the dates, count availability there and book there. `embed: { location: 'kyiv' }` starts at one location; `<RequiplyLocation location="kyiv" hidden />` does it for one page. Nothing changes for a business with one location.
- `RequiplyProduct.byLocation`: units per pickup location on those businesses.
- Needs the booking portal widget runtime from 2026-12-09.
- `@requiply/api-sdk` ^0.5.0 (pickup locations on the public API).

## 0.1.1

- `useRequiplyServer()` runs on every server runtime: Nuxt picks a `nuxt/server` version on Nitro v3 (Nuxt 5, or Nuxt 4.7+ with `nitro` installed) and other server builders, and the Nitro 2 version on `nitropack`, as the Nuxt module server compatibility guide describes. Its `event` parameter now also accepts a `nuxt/server` request event.
- Runtime config types augment `nuxt/schema`, so `requiply` keys are typed in server code on either Nitro.
- `@nuxt/kit` ^4.7.1. Tests run on Nitro 2 and Nitro v3.

## 0.1.0

First release.

- Booking widget components: `<RequiplyBookButton>`, `<RequiplyProductCard>`, `<RequiplyProductList>`, `<RequiplyPriceTiers>`, `<RequiplyBundle>`, `<RequiplyDatePicker>`, `<RequiplyCartButton>`, `<RequiplyPortalButton>`, `<RequiplyAccountLinks>` and `<RequiplyCallButton>`, with server-rendered fallback in the default slot. The widget runtime loads from the booking portal, configured by the `requiply.embed` options.
- `useRequiplyEmbed()`: the visitor's cart as reactive state, plus `addToCart()`, `setDates()`, `openCart()`, `checkout()` and more for your own cart UI.
- `useRequiply()`: the `@requiply/api-sdk` client with the publishable key, in pages and during SSR.
- `useRequiplyServer(event)`: the client with the secret key in server routes; the key stays in private runtime config. A secret key put in the publishable slot stops the build and the render.
- `#requiply` alias for the SDK's types and `RequiplyError`.
- Customization: `embed.theme` design tokens (`--rq-*` variables, also settable from your own CSS), `embed.messages` for your own wording per language, CSS parts on every widget element (`::part(btn)`), and `embed.css` injected into every widget.
- Icons: a calendar on the floating cart and `<RequiplyCartButton>`, a plus on "Add to booking" by default (`embed.cartIcon`, `embed.buttonIcon` change them).
- Widget cards line up out of the box: in the product list and in a site's own grid of `<RequiplyProductCard>`s, images, two-line names, prices and buttons share one level, and product photos no longer show grey bars beside them (booking portal widget runtime from 2026-11-29).
- `<RequiplyProduct>` and `useRequiplyProduct()`: a product in your own markup, server-rendered from the public catalog, with live availability for the chosen dates, the formatted price, the cart quantity and `add()` / `setQuantity()` once the widgets load. Needs the booking portal's widget runtime from 2026-11-29 or later for tokens, wording, parts and `css`.
