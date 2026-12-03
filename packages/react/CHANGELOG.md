# Changelog

## 0.1.1

- README: the Next.js product page example now builds on Next.js 16 (route params read inside `<Suspense>`), with a note on not-found status codes. No code changes.

## 0.1.0

First release.

- `RequiplyProvider` loads the booking widgets once per page, applies theme tokens, and refuses a secret key in `publishableKey`. `RequiplyScript` renders the script tag for a server-rendered `<head>`.
- Widget components (`RequiplyBookButton`, `RequiplyProductCard`, `RequiplyProductList`, `RequiplyDatePicker`, `RequiplyCartButton` and five more), server-renderable and usable in React Server Components, with fallback children and remounting on prop changes.
- `useRequiplyCart()`: the cart and widget actions, hydration-safe through `useSyncExternalStore`.
- `RequiplyProduct` and `useRequiplyProduct()`: a product in your own markup, from `initial` server data or one batched catalog request, then live availability and cart quantity.
- `useRequiply()`: the `@requiply/api-sdk` client with the publishable key. `fetchProducts()` for Server Components and loaders.
- Tested with React 19 in Vite and in a Next.js 16 App Router production build.
