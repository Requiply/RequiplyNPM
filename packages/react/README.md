<p align="center">
  <a href="https://requiply.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/requiply-logo-white.svg">
      <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/requiply-logo.svg" alt="Requiply" height="44">
    </picture>
  </a>
</p>

<p align="center"><b>for React and Next.js</b></p>

<p align="center">
  <a href="https://npmjs.com/package/@requiply/react"><img src="https://img.shields.io/npm/v/@requiply/react/latest.svg?style=flat&colorA=1d1d1b&colorB=016e88" alt="npm version"></a>
  <a href="https://github.com/Requiply/RequiplyNPM/blob/main/packages/react/LICENSE"><img src="https://img.shields.io/npm/l/@requiply/react.svg?style=flat&colorA=1d1d1b&colorB=016e88" alt="License"></a>
</p>

<p align="center">
  <a href="https://requiply.com">Requiply</a> ·
  <a href="https://portal.requiply.com/stalford-studio-en">Demo booking page</a> ·
  <a href="https://www.npmjs.com/package/@requiply/api-sdk">API SDK</a> ·
  <a href="https://www.npmjs.com/package/@requiply/nuxt">Nuxt module</a>
</p>

# Requiply for React

Build the website of a rental business on [Requiply](https://requiply.com) with React: Next.js, Vite, or what Lovable, Bolt and v0 generate. Your pages show the catalog with live prices and availability for the visitor's dates; visitors fill a cart and check out in the Requiply booking portal, where the business already takes payments and confirms bookings. Availability, pricing, deposits, checkout and the back office are already built; you design the site.

- **Booking widgets as components**: `<RequiplyBookButton>`, `<RequiplyProductCard>`, `<RequiplyProductList>`, a date picker, a cart and more. They render on the server (they work as React Server Components), take the business's brand from Requiply, and line up in any grid.
- **Your own UI on top**: `<RequiplyProduct>` and `useRequiplyProduct()` hand you the product, live availability and cart actions for your own markup; `useRequiplyCart()` drives the cart from anywhere.
- **Styled your way**: design tokens, own wording per language, CSS parts and injected CSS.
- **Hydration-safe** state from `useSyncExternalStore`, and the [`@requiply/api-sdk`](https://www.npmjs.com/package/@requiply/api-sdk) client with a publishable key.

<p align="center">
  <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/widgets.webp" alt="A date picker above four product cards with price, availability, quantity and Add to booking" width="100%">
</p>

## Quick start

```bash
npm install @requiply/react
```

Wrap the app once. `org` is the end of your booking page address: `portal.requiply.com/my-rental` gives `my-rental`.

```tsx
// main.tsx (Vite)
import { RequiplyProvider } from '@requiply/react'

createRoot(document.getElementById('root')!).render(
  <RequiplyProvider org="my-rental">
    <App />
  </RequiplyProvider>,
)
```

Then place widgets anywhere. Products are named by their slug, which Requiply shows under Settings > Integrations > Website embed ("Find a product slug"), and which API results carry as `slug`.

```tsx
import { RequiplyBookButton, RequiplyDatePicker } from '@requiply/react'

export function TentPage() {
  return (
    <>
      <RequiplyDatePicker />
      <h1>Festival tent 6x12</h1>
      <RequiplyBookButton item="festival-tent-6x12" />
    </>
  )
}
```

## Next.js (App Router)

The provider is a client component; the widget components are not, so they render in Server Components. Load the script from the root layout's `<head>` so the widgets start before React hydrates:

```tsx
// app/layout.tsx
import { RequiplyProvider, RequiplyScript } from '@requiply/react'

const org = 'my-rental'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <RequiplyScript org={org} />
      </head>
      <body>
        <RequiplyProvider org={org}>{children}</RequiplyProvider>
      </body>
    </html>
  )
}
```

Read products on the server for the HTML (search engines see names and prices) with `fetchProducts()`, from the public catalog, no API key needed:

```tsx
// app/products/[slug]/page.tsx
import { fetchProducts, RequiplyBookButton, RequiplyPriceTiers } from '@requiply/react'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

async function getProduct(slug: string) {
  'use cache'
  return (await fetchProducts({ org: 'my-rental' }, [slug]))[0] ?? null
}

// Next.js 16: route params are request data, so the part that reads them goes inside <Suspense>.
export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={null}>
      <Product params={params} />
    </Suspense>
  )
}

async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await getProduct(slug)
  if (!product) notFound()
  return (
    <article>
      {product.imageUrl && <img src={product.imageUrl} alt={product.name} />}
      <h1>{product.name}</h1>
      <p style={{ whiteSpace: 'pre-line' }}>{product.description}</p>
      <RequiplyBookButton item={slug}>
        <p>From ${product.price} / {product.priceType}</p>
      </RequiplyBookButton>
      <RequiplyPriceTiers item={slug} />
    </article>
  )
}
```

The page prerenders its shell and streams the product in. An unknown slug shows Next.js's not-found page with a `noindex` tag; since the response already started streaming, its status stays 200. If you need real 404 status codes, list your slugs with `generateStaticParams` and set `export const dynamicParams = false`.

`<RequiplyProduct>` takes a render function, and functions cannot cross from server to client, so use it (and the hooks) in a `'use client'` component; pass server-read products in as `initial`.

## Components

Each renders an element that the widget runtime fills in a shadow root, so your CSS and theirs never clash. Children are server-rendered fallback, covered once the widget loads. All take `className`, `style` and `id` too.

| Component | What it shows | Props |
| --- | --- | --- |
| `<RequiplyBookButton>` | Price, availability for the dates, quantity, "Add to booking" | `item`, `call` |
| `<RequiplyProductCard>` | Photo, name, price, "Add to booking" | `item` |
| `<RequiplyProductList>` | A grid of product cards | `category` (id), `limit`, `search`, `showSearch`, `kind` (`rental`, `sale`, `all`) |
| `<RequiplyPriceTiers>` | Price per rental length | `item` |
| `<RequiplyBundle>` | A kit with its parts and "Add to booking" | `bundle` (bundle id) |
| `<RequiplyDatePicker>` | The rental period field and picker; fills its container's width | |
| `<RequiplyCartButton>` | Cart button with the unit count; hides the floating cart | `label` |
| `<RequiplyPortalButton>` | "Book online": checkout with the cart, or the booking page | `label`, `ghost` |
| `<RequiplyAccountLinks>` | "Sign in" and "Register", or the customer's initials | `loginLabel`, `registerLabel`, `hideRegister`, `showName` |
| `<RequiplyCallButton>` | Opens the call window with your numbers and hours | `label`, `iconOnly` |
| `<RequiplyLocation>` | "Any location" or one pickup location, for a business with several; nothing for a business with one | `location` (id, name, city or `any`), `hidden` |

A business with several pickup locations also gets the location choice next to `<RequiplyDatePicker>`, in the date picker and in the cart. Availability is counted at the chosen location and the checkout books there. `embed={{ location: 'kyiv' }}` starts every page at one location; `<RequiplyLocation location="kyiv" hidden />` does it for one page.

```tsx
<RequiplyProductList showSearch limit={24} />
<RequiplyCartButton label="Booking" />
<RequiplyBundle bundle="6b1f0c9e-2d7a-4b3e-9c55-0e1f2a3b4c5d" />
```

## Your own markup: `<RequiplyProduct>`

<p align="center">
  <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/headless.webp" alt="Dark custom product cards with category, name, price, availability for the dates and a Rent button" width="100%">
</p>

```tsx
'use client'
import { RequiplyProduct, type RequiplyProductData } from '@requiply/react'

export function Tiles({ products }: { products: RequiplyProductData[] }) {
  return (
    <div className="grid">
      {products.map(initial => (
        <RequiplyProduct key={initial.id} item={initial.slug ?? initial.id} initial={initial}>
          {({ product, ready, price, hasDates, available, soldOut, inCart, add, setQuantity }) => product && (
            <article className="card">
              <div className="card__img">{product.imageUrl && <img src={product.imageUrl} alt={product.name} />}</div>
              <h3 className="card__name">{product.name}</h3>
              <div className="card__foot">
                <p>{price ?? product.price} / {product.priceType}</p>
                <p className="card__status">{ready && hasDates && available !== null ? `${available} free on your dates` : ' '}</p>
                {inCart
                  ? <div className="card__action card__qty">
                      <button onClick={() => setQuantity(inCart - 1)}>−</button><span>{inCart}</span>
                      <button disabled={available !== null && inCart >= available} onClick={() => setQuantity(inCart + 1)}>+</button>
                    </div>
                  : <button className="card__action" disabled={!ready || soldOut} onClick={() => add()}>Rent</button>}
              </div>
            </article>
          )}
        </RequiplyProduct>
      ))}
    </div>
  )
}
```

Keep a grid level: a fixed image box (`aspect-ratio: 4 / 3; overflow: hidden`), a fixed two-line name (`height`, not `min-height`), a status line that keeps its height, the footer at the bottom (`margin-top: auto` in a `height: 100%` flex column), and one size for the button and the stepper. Without `initial`, all products of a page are read in one catalog request in the browser.

## Hooks

```tsx
'use client'
import { useRequiplyCart } from '@requiply/react'

export function CartBadge() {
  const { ready, count, openCart } = useRequiplyCart()
  return <button disabled={!ready} onClick={openCart}>Cart {count}</button>
}
```

| `useRequiplyCart()` | |
| --- | --- |
| `ready` | True once the widgets loaded, right after hydration. |
| `cart`, `count` | Items, kits, products for sale, services, dates and the unit count. Empty on the server. |
| `addToCart(slugOrId, quantity?)` | Adds like "Add to booking", asking for dates first when bookings start from dates. |
| `setQuantity(id, n)`, `remove(id)`, `clear()`, `setDates(start, end)` | Change the cart. |
| `openCart()`, `openDatePicker()`, `openCall()`, `checkout()` | Open the drawers and dialogs, or go to checkout. |

`useRequiplyProduct(item, { initial })` returns what `<RequiplyProduct>` passes to its function. `useRequiply()` returns the API client with the provider's `publishableKey` (catalog, availability, prices, booking requests).

## Customization

<p align="center">
  <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/themed.webp" alt="The same product cards restyled with teal uppercase buttons and square corners" width="100%">
</p>

```tsx
<RequiplyProvider
  org="my-rental"
  embed={{
    theme: { primary: '#016e88', font: 'Inter, sans-serif', radiusControl: '2px', controlHeight: '44px' },
    messages: { add: 'Rent it', uk: { add: 'Орендувати' } },
    css: '.rq-btn { text-transform: uppercase; }',
    floatingCart: false,
  }}
>
```

Tokens become `--rq-*` CSS variables, settable from your own CSS too (`.dark { --rq-surface: #111827 }`). Every element inside a widget is a CSS part named after its class without `rq-`: `.requiply-card::part(btn) { border-radius: 0 }`. Pass the same `embed` to `<RequiplyScript>` when you use it. The full list of options, tokens, parts and text keys is in the [Nuxt module's README](https://github.com/Requiply/RequiplyNPM/tree/main/packages/nuxt#customization); both packages share them.

## API keys and server code

The browser only ever gets a publishable key (`rq_pk_...`), and the provider refuses to render with a secret one. Bookings, clients, sales and reports need a secret key (`rq_sk_...`): use [`@requiply/api-sdk`](https://www.npmjs.com/package/@requiply/api-sdk) in server code only, such as a Next.js route handler or server action, behind your own auth:

```ts
// app/api/owner/summary/route.ts
import { RequiplyClient } from '@requiply/api-sdk'

const requiply = new RequiplyClient({ apiKey: process.env.REQUIPLY_SECRET_KEY! })

export async function GET() {
  // check your own auth here: the secret key acts as the whole business
  const report = await requiply.reports.revenue({ groupBy: 'month' })
  return Response.json({ revenue: report.totals.totalRevenue, currency: report.currency })
}
```

## License

[MIT](https://github.com/Requiply/RequiplyNPM/blob/main/packages/react/LICENSE)
