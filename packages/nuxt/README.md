<p align="center">
  <a href="https://requiply.com">
    <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/banner.webp" alt="Requiply for Nuxt: a date picker and two product cards with live prices, availability and Add to booking buttons" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://npmjs.com/package/@requiply/nuxt"><img src="https://img.shields.io/npm/v/@requiply/nuxt/latest.svg?style=flat&colorA=1d1d1b&colorB=016e88" alt="npm version"></a>
  <a href="https://npm.chart.dev/@requiply/nuxt"><img src="https://img.shields.io/npm/dm/@requiply/nuxt.svg?style=flat&colorA=1d1d1b&colorB=016e88" alt="npm downloads"></a>
  <a href="https://github.com/Requiply/RequiplyNPM/blob/main/packages/nuxt/LICENSE"><img src="https://img.shields.io/npm/l/@requiply/nuxt.svg?style=flat&colorA=1d1d1b&colorB=016e88" alt="License"></a>
  <a href="https://nuxt.com/modules/requiply"><img src="https://img.shields.io/badge/Nuxt-1d1d1b?logo=nuxt&logoColor=00DC82" alt="Nuxt"></a>
</p>

<p align="center">
  <a href="https://requiply.com">Requiply</a> ·
  <a href="https://portal.requiply.com/stalford-studio-en">Demo booking page</a> ·
  <a href="https://www.npmjs.com/package/@requiply/api-sdk">API SDK</a> ·
  <a href="https://github.com/Zafiiovskiy/requiply-skills/tree/main/requiply-nuxt">Agent skill</a>
</p>

# Requiply for Nuxt

Build the website of a rental business on [Requiply](https://requiply.com) with Nuxt. Your pages show the catalog with live prices and availability for the visitor's dates; visitors fill a cart and check out in the Requiply booking portal, where the business already takes payments and confirms bookings. You keep full control of the design.

- **Booking widgets as Vue components.** `<RequiplyBookButton>`, `<RequiplyProductCard>`, `<RequiplyProductList>`, a date picker, a cart and more, server-rendered with SEO fallback and lined up in any grid out of the box.
- **Your own UI on top.** `<RequiplyProduct>` hands you the product, live availability and cart actions to render in your own markup. `useRequiplyEmbed()` drives the cart from your header or anywhere else.
- **Styled your way.** Design tokens, your own wording per language, CSS parts and injected CSS. The widgets take the business's brand color from Requiply until you say otherwise.
- **The Requiply API on both sides.** `useRequiply()` with a publishable key in pages and during SSR, `useRequiplyServer(event)` with a secret key in server routes for bookings, clients, sales and reports. The secret key never reaches the browser.
- **Typed end to end** with [`@requiply/api-sdk`](https://www.npmjs.com/package/@requiply/api-sdk).

## Contents

- [Quick start](#quick-start)
- [Components](#components)
- [Composables](#composables)
- [Customization](#customization)
- [Recipes](#recipes)
- [Configuration](#configuration)
- [API keys and security](#api-keys-and-security)
- [Coming from WordPress](#coming-from-wordpress)
- [Building with an AI coding agent](#building-with-an-ai-coding-agent)

## Quick start

**1. Install**

```bash
npx nuxt module add @requiply/nuxt
```

**2. Connect your booking page.** `org` is the end of your booking page address: `portal.requiply.com/my-rental` gives `my-rental`.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@requiply/nuxt'],
  requiply: {
    org: 'my-rental',
  },
})
```

**3. Add a booking button** to any page. Products are named by their slug, which Requiply shows under Settings > Integrations > Website embed ("Find a product slug").

```vue
<template>
  <h1>Festival tent 6x12</h1>
  <RequiplyBookButton item="festival-tent-6x12" />
</template>
```

That is all the widgets need. To read the catalog in your own code (for example a server-rendered product page), add API keys from Requiply under Settings > API keys:

```bash
# .env
NUXT_PUBLIC_REQUIPLY_PUBLISHABLE_KEY=rq_pk_...   # public, for useRequiply()
NUXT_REQUIPLY_SECRET_KEY=rq_sk_...               # server only, for useRequiplyServer()
```

## Components

Every booking widget renders a placeholder that the Requiply widget runtime fills in a shadow root, so your CSS and theirs never clash. Anything you put inside a component is server-rendered fallback for search engines and visitors without JavaScript; the widget covers it once it loads. All of them are auto-imported.

<p align="center">
  <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/widgets.webp" alt="A date picker above four product cards: camera, video switcher, microphone and projector, each with price, availability, quantity and Add to booking" width="100%">
</p>
<p align="center"><sub>Out of the box: the business's own color and corners from Requiply, nothing configured.</sub></p>

### `<RequiplyBookButton>`

Price, availability for the chosen dates, quantity and "Add to booking" for one product. Place it on a product page you designed yourself.

```vue
<RequiplyBookButton item="festival-tent-6x12">
  <!-- server-rendered fallback -->
  <a href="https://portal.requiply.com/my-rental">Festival tent 6x12, from $90 / day</a>
</RequiplyBookButton>

<!-- with a call button next to it -->
<RequiplyBookButton item="festival-tent-6x12" call="label" />
```

| Prop | Type | |
| --- | --- | --- |
| `item` | `string` | Product slug. Required. |
| `call` | `boolean \| 'off' \| 'icon' \| 'label'` | Call button beside "Add to booking". Defaults to `embed.callButton`. |

### `<RequiplyProductCard>`

A complete card: photo, name, price, availability and "Add to booking". Cards placed side by side in your grid line up row by row.

```vue
<div class="grid">
  <RequiplyProductCard
    v-for="slug in ['festival-tent-6x12', 'dance-floor', 'led-uplight']"
    :key="slug"
    :item="slug"
  />
</div>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
</style>
```

| Prop | Type | |
| --- | --- | --- |
| `item` | `string` | Product slug. Required. |

### `<RequiplyProductList>`

A grid of product cards with optional search, for a catalog page in one line.

```vue
<RequiplyProductList show-search :limit="24" />

<!-- one category (and its subcategories), products for sale included -->
<RequiplyProductList category="7c0e2c4e-6f1a-4d61-9b52-1f0d3c2a8e10" kind="all" />
```

| Prop | Type | |
| --- | --- | --- |
| `category` | `string` | Category id, from `useRequiply().categories.list()`. |
| `limit` | `number` | Most products to show. |
| `search` | `string` | Initial search text. |
| `showSearch` | `boolean` | Shows a search field above the grid. |
| `kind` | `'rental' \| 'sale' \| 'all'` | Rentals (default), products for sale, or both. |

### `<RequiplyDatePicker>`

The rental period field. It opens the date picker, which follows the business's working hours, buffers, minimum durations and availability. It fills the width of its container.

```vue
<section class="hero">
  <h1>Event equipment, delivered</h1>
  <div style="max-width: 560px"><RequiplyDatePicker /></div>
</section>
```

<p align="center">
  <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/dates.webp" alt="The date picker dialog: two months with the chosen days highlighted, and available pickup and return times" width="100%">
</p>

### `<RequiplyCartButton>`

A cart button with the unit count that opens the cart drawer. Placing one hides the floating cart button.

```vue
<header>
  <NuxtLink to="/">Acme Rentals</NuxtLink>
  <RequiplyCartButton label="Booking" />
</header>
```

| Prop | Type | |
| --- | --- | --- |
| `label` | `string` | Button text. Defaults to "Your booking" in the visitor's language. |

<p align="center">
  <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/cart.webp" alt="The cart drawer open over the catalog: dates, two products with quantities, subtotal, deposit, total and Continue to checkout" width="100%">
</p>
<p align="center"><sub>The cart: dates, lines, add-on services and totals, then checkout in the booking portal.</sub></p>

### `<RequiplyPriceTiers>`

The price per rental length when the business gives discounts for longer rentals.

```vue
<RequiplyPriceTiers item="festival-tent-6x12" />
```

| Prop | Type | |
| --- | --- | --- |
| `item` | `string` | Product slug. Required. |

### `<RequiplyBundle>`

A kit (bundle) card with its parts, price and "Add to booking", including kits where the visitor picks options.

```vue
<RequiplyBundle bundle="6b1f0c9e-2d7a-4b3e-9c55-0e1f2a3b4c5d" />
```

| Prop | Type | |
| --- | --- | --- |
| `bundle` | `string` | Bundle id, from `useRequiply().bundles.list()`. Required. |

### `<RequiplyPortalButton>`

"Book online": checkout with the cart, or the booking page when the cart is empty.

```vue
<RequiplyPortalButton label="Book now" />
<RequiplyPortalButton ghost />
```

| Prop | Type | |
| --- | --- | --- |
| `label` | `string` | Button text. |
| `ghost` | `boolean` | Outlined instead of filled. |

### `<RequiplyAccountLinks>`

"Sign in" and "Register" to the customer's booking portal account; once signed in, their initials linking to the account.

```vue
<RequiplyAccountLinks hide-register />
```

| Prop | Type | |
| --- | --- | --- |
| `loginLabel`, `registerLabel` | `string` | Link texts. |
| `hideRegister` | `boolean` | Only "Sign in". |
| `showName` | `boolean` | The customer's first name next to the initials. |

### `<RequiplyCallButton>`

Opens the call window with your phone numbers (`embed.phones`, else the business's phone) and working hours.

```vue
<RequiplyCallButton />
<RequiplyCallButton icon-only />
```

| Prop | Type | |
| --- | --- | --- |
| `label` | `string` | Button text. |
| `iconOnly` | `boolean` | The phone icon alone. |

### `<RequiplyLocation>`

For a business with several pickup locations: "Any location" (the default) or one location. Availability, the calendar and kits are counted there, and the checkout books there. The same choice also shows next to `<RequiplyDatePicker>`, in the date picker and in the cart. Renders nothing for a business with one location.

```vue
<RequiplyLocation />
<!-- A page per location: start this page at Kyiv without showing the choice -->
<RequiplyLocation location="kyiv" hidden />
```

| Prop | Type | |
| --- | --- | --- |
| `location` | `string` | Picks this location on the page: its id, name or city (`kyiv`), or `any`. |
| `hidden` | `boolean` | Picks `location` without showing the choice. |

### `<RequiplyProduct>`: your own markup

Renders nothing itself: it hands its slot the product and the cart actions, and the widgets keep handling dates, the cart drawer and checkout. The product is server-rendered from the public catalog (all `<RequiplyProduct>` of a page in one request); availability for the chosen dates, the formatted price and the cart quantity arrive once the widgets load.

<p align="center">
  <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/headless.webp" alt="Four dark custom product cards built with RequiplyProduct: category, name, price, availability for the dates, and a Rent button or an in-booking stepper" width="100%">
</p>

```vue
<script setup lang="ts">
const { data } = await useAsyncData('shop', () => useRequiply().inventory.list({ limit: 8 }))
</script>

<template>
  <div class="grid">
    <RequiplyProduct
      v-for="item in data?.items ?? []"
      :key="item.id"
      v-slot="{ product, ready, price, hasDates, available, soldOut, inCart, add, setQuantity }"
      :item="item.slug ?? item.id"
    >
      <article v-if="product" class="card">
        <div class="card__img">
          <img v-if="product.imageUrl" :src="product.imageUrl" :alt="product.name">
        </div>
        <h3 class="card__name">{{ product.name }}</h3>
        <div class="card__foot">
          <p>{{ price ?? `${product.price} ${item.currency}` }} / {{ product.priceType }}</p>
          <!-- always rendered, so cards keep one height -->
          <p class="card__status">
            {{ ready && hasDates && available !== null ? `${available} free on your dates` : '\u00a0' }}
          </p>
          <div v-if="inCart" class="card__action card__qty">
            <button @click="setQuantity(inCart - 1)">−</button><span>{{ inCart }}</span>
            <button
              :disabled="available !== null && inCart >= available"
              @click="setQuantity(inCart + 1)"
            >+</button>
          </div>
          <button v-else class="card__action" :disabled="!ready || soldOut" @click="add()">Rent</button>
        </div>
      </article>
    </RequiplyProduct>
  </div>
</template>

<style scoped>
/* Rows line up: the card fills its cell, image and name take fixed space,
   the footer sits at the bottom. */
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
.card { box-sizing: border-box; height: 100%; display: flex; flex-direction: column; gap: 8px; }
.card__img { aspect-ratio: 4 / 3; overflow: hidden; }
.card__img img { display: block; width: 100%; height: 100%; object-fit: contain; }
.card__name {
  margin: 0; line-height: 1.3; height: calc(2 * 1.3em); /* two lines, fixed */
  overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.card__foot { margin-top: auto; display: flex; flex-direction: column; gap: 6px; }
.card__status { margin: 0; min-height: 1.4em; }
.card__action { box-sizing: border-box; height: 42px; width: 100%; }
.card__qty { display: grid; grid-template-columns: 42px 1fr 42px; align-items: center; }
</style>
```

Slot values: `product` (`id`, `name`, `slug`, `kind`, `price`, `priceType`, `depositAmount`, `description`, `imageUrl`, `images`, `categoryId`, `categoryName`, `pricingTiers`, `properties`, `totalQuantity`, `availableQuantity`, `unlimited`), `pending`, `ready`, `price` (formatted), `hasDates`, `available`, `soldOut`, `inCart`, `add(quantity?)`, `setQuantity(quantity)` and `remove()`.

## Composables

### `useRequiply()`

The [`@requiply/api-sdk`](https://www.npmjs.com/package/@requiply/api-sdk) client with the publishable key, for pages and components, in the browser and during SSR. It reads the organization, categories, services, catalog, kits, availability and prices, and sends booking requests.

```vue
<script setup lang="ts">
const requiply = useRequiply()
const { data: categories } = await useAsyncData('categories', () => requiply.categories.list())
const { data: tents } = await useAsyncData('tents', () =>
  requiply.inventory.list({ search: 'tent', limit: 12 }))
</script>
```

### `useRequiplyEmbed()`

The visitor's cart as reactive state, and the widget actions, for your own cart button, "Book" links or a dates field.

```vue
<script setup lang="ts">
const { ready, count, openCart, addToCart, setDates, checkout } = useRequiplyEmbed()
</script>

<template>
  <button :disabled="!ready" @click="openCart">Cart ({{ count }})</button>
  <button @click="addToCart('festival-tent-6x12')">Book this tent</button>
</template>
```

| Returns | |
| --- | --- |
| `ready` | True once the widgets loaded, right after hydration. |
| `cart`, `count` | Items, kits, products for sale, services, dates and the unit count. Empty on the server. |
| `addToCart(slugOrId, quantity?)` | Adds like "Add to booking": asks for dates first when the business starts bookings from dates, then opens the cart. |
| `setQuantity(id, n)`, `remove(id)`, `clear()` | Change the cart. |
| `setDates(start, end)` | ISO date-times in the business's time zone, or `null`s. |
| `openCart()`, `openDatePicker()`, `openCall()` | Open the drawers and dialogs. |
| `checkout()` | Checkout in the booking portal with the cart. |
| `whenReady()` | The widget runtime once loaded, for anything else. |

### `useRequiplyProduct(item)`

The script form of `<RequiplyProduct>`, for a product page in your own markup.

```ts
const route = useRoute()
const { product, price, available, inCart, add } = useRequiplyProduct(() => String(route.params.slug))
```

### `useRequiplyServer(event)`

The client with the secret key, auto-imported in `server/`. It reaches everything the API allows: bookings, clients, sales, inventory edits and reports.

```ts
// server/api/owner/summary.get.ts
export default defineEventHandler(async (event) => {
  await requireOwner(event) // your own auth: the secret key acts as the whole business
  const report = await useRequiplyServer(event).reports.revenue({ groupBy: 'month' })
  // Return only what the page needs. Money is in major units of report.currency.
  return {
    revenue: report.totals.totalRevenue,
    bookings: report.totals.bookingCount,
    currency: report.currency,
  }
})
```

It works on every Nuxt server runtime: Nitro 2 (Nuxt 3 and 4), and Nitro v3 (Nuxt 5, or Nuxt 4.7+ with `nitro` installed) through `nuxt/server`.

Errors are `RequiplyError` (auto-imported in `server/`) with `status`, `reason` and `data`. Types come from `#requiply`:

```ts
import type { InventoryItem, RequiplyCart, RequiplyProduct } from '#requiply'
```

## Customization

Four levels, from a color change to your own markup. Mix them freely.

<p align="center">
  <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/themed.webp" alt="The same four product cards restyled: teal buttons with uppercase labels, square corners and Inter type" width="100%">
</p>
<p align="center"><sub>The cards from the top of this page, restyled with a few tokens and three CSS parts.</sub></p>

**1. Design tokens.** Written to `:root` as `--rq-*` variables, so you can just as well set them in your own CSS, per page or per element.

```ts
requiply: {
  embed: {
    theme: {
      primary: '#016e88',      // also derives the text on it, links and shades
      font: 'Inter, sans-serif',
      radiusCard: '4px',
      radiusControl: '2px',
      controlHeight: '44px',   // buttons, fields, steppers
      border: '#e4e7eb',
      range: '#016e88',        // chosen days in the date picker
    },
  },
}
```

```css
/* the same from CSS, for example a dark section */
.dark { --rq-surface: #111827; --rq-text: #f3f4f6; --rq-border: rgba(255, 255, 255, .12); }
```

All tokens: `primary`, `onPrimary`, `link`, `font`, `fontSize`, `text`, `surface`, `mutedBg`, `border`, `inputBorder`, `controlHeight`, `radiusCard`, `radiusControl`, `radiusPill`, `radiusImage`, `success`, `successBg`, `danger`, `range`, `rangeSoft`, `onRange`, `overlay`.

**2. Your own wording**, for every language or per language:

```ts
embed: {
  messages: {
    add: 'Rent it',                 // every language
    uk: { add: 'Орендувати' },      // one language, wins over the line above
  },
}
```

Common keys: `add`, `buy`, `inCart`, `chooseDates`, `checkAvailability`, `availableCount` (`{n} available`), `unavailable`, `cartTitle`, `checkout`, `bookOnline`, `login`, `register`.

**3. CSS parts.** Every element inside a widget is a [CSS part](https://developer.mozilla.org/docs/Web/CSS/::part) named after its class without the `rq-` prefix, usable from any stylesheet, Vue scoped styles included:

```css
.requiply-card::part(btn) { text-transform: uppercase; letter-spacing: .06em; }
.requiply-card::part(card__name) { font-size: 14px; }
.requiply-button::part(price__amount) { color: #016e88; }
[data-requiply="cart"]::part(drawer) { width: 480px; }
```

For what parts cannot express (descendants, states), add CSS inside every widget, the cart and dialogs included:

```ts
embed: {
  css: '.rq-btn:hover:not(:disabled) { filter: none; background: #015a70; }',
}
```

**4. Your own markup** with [`<RequiplyProduct>`](#requiplyproduct-your-own-markup).

## Recipes

### Product page with SEO

```vue
<!-- app/pages/products/[slug].vue -->
<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))
const requiply = useRequiply()

const { data: product } = await useAsyncData(() => `product-${slug.value}`, async () => {
  const found = (await requiply.inventory.list({ slugs: [slug.value] })).items[0]
  return found ? (await requiply.inventory.getGroup(found.id)).itemGroup : null
})
if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: 'Product not found', fatal: true })
}

const images = computed(() => product.value?.images ?? [])
const image = computed(() => (images.value.find(i => i.isDefault) ?? images.value[0])?.url)
// Descriptions are multi-line plain text: one line of about 160 characters for search engines.
const summary = computed(() => product.value?.description?.replace(/\s+/g, ' ').trim().slice(0, 160))
useSeoMeta({
  title: () => product.value?.name,
  description: () => summary.value,
  ogImage: () => image.value,
})
</script>

<template>
  <article>
    <img v-if="image" :src="image" :alt="product?.name">
    <h1>{{ product?.name }}</h1>
    <p style="white-space: pre-line">{{ product?.description }}</p>
    <RequiplyBookButton :item="slug">
      <p>{{ product?.basePrice }} {{ product?.currency }} / {{ product?.priceType }}</p>
    </RequiplyBookButton>
    <RequiplyPriceTiers :item="slug" />
  </article>
</template>
```

### Header with your own cart button

```vue
<script setup lang="ts">
const { ready, count, openCart } = useRequiplyEmbed()
</script>

<template>
  <header class="site-header">
    <NuxtLink to="/">Acme Rentals</NuxtLink>
    <RequiplyAccountLinks hide-register />
    <button type="button" :disabled="!ready" @click="openCart">
      Booking <span>{{ count }}</span>
    </button>
  </header>
</template>
```

Set `embed: { floatingCart: false }` when your own button replaces the floating one.

### Booking request from your own form

The cart and portal checkout cover most sites. When a form of your own is required:

```ts
const result = await useRequiply().bookings.create({
  startDate: '2026-07-01T09:00',   // the business's time zone, within working hours
  endDate: '2026-07-03T18:00',
  items: [{ groupId: product.id, quantity: 1 }],
  deliveryType: 'pickup',
  asRequest: true,                 // staff approve it in Requiply
  client: { name, email, phone },
})
if (!result.success) {
  // result.reason: 'unavailable', 'working_hours' or 'minimum_duration'
}
```

## Configuration

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@requiply/nuxt'],
  requiply: {
    org: 'my-rental',
    embed: {
      floatingCart: true,
      cartPosition: 'right',
      phones: [{ number: '+15551234567', label: 'Rentals desk' }],
      callButton: 'icon',
      theme: { primary: '#016e88' },
    },
  },
})
```

| Option | Env variable | Default | |
| --- | --- | --- | --- |
| `org` | `NUXT_PUBLIC_REQUIPLY_ORG` | | Booking page code. Needed by the widgets. |
| `publishableKey` | `NUXT_PUBLIC_REQUIPLY_PUBLISHABLE_KEY` | | `rq_pk_...` for `useRequiply()`. |
| `secretKey` | `NUXT_REQUIPLY_SECRET_KEY` | | `rq_sk_...` for `useRequiplyServer()`. Use the env variable. |
| `apiUrl` | `NUXT_PUBLIC_REQUIPLY_API_URL` | `https://api.requiply.com` | |
| `portalUrl` | `NUXT_PUBLIC_REQUIPLY_PORTAL_URL` | `https://portal.requiply.com` | |
| `embed` | | `true` | Widget options below, or `false` for an API-only site. |
| `components` | | `true` | Registers the `<Requiply*>` components. |

| `embed` option | Values | Default |
| --- | --- | --- |
| `locale` | `en`, `uk`, `es`, `pl` | `<html lang>`, then the business's language |
| `color` | hex | the booking page color |
| `corners` | `sharp`, `soft`, `rounded` | the booking page setting |
| `floatingCart` | boolean | `true` |
| `cartPosition` | `right`, `left` | `right` |
| `currencyDisplay` | `symbol`, `code` | `symbol` |
| `startFrom` | `items`, `dates` | the business's booking setting |
| `location` | pickup location id, name or city, `any` | `any` (several pickup locations only) |
| `returnUrl`, `siteUrl` | URL | the page booked from, the site origin |
| `phones` | `string[]` or `{ number, label }[]` | the business's phone |
| `callButton` | `off`, `icon`, `label` | `off` |
| `callFloating` | `off`, `mobile`, `all` | `off` |
| `callNote`, `callHours` | text, boolean | none, `true` |
| `cartIcon` | `cart`, `calendar`, `truck`, `none` | `calendar` |
| `buttonIcon` | `cart`, `calendar`, `truck`, `plus`, `none` | `plus` |
| `iconStyle` | `outline`, `filled` | `outline` |
| `theme`, `messages`, `css` | see [Customization](#customization) | |
| `scriptUrl` | URL | `<portalUrl>/embed/v1/requiply-embed.js` |

## API keys and security

| | Publishable key `rq_pk_` | Secret key `rq_sk_` |
| --- | --- | --- |
| Where | `useRequiply()`, anywhere | `useRequiplyServer(event)`, `server/` only |
| Stored in | public runtime config (it is printed into pages, by design) | private runtime config |
| Reaches | organization, categories, services, catalog, kits, availability, prices, booking requests | everything, including bookings, clients, sales, inventory edits and reports |

- The module refuses to build, and to render, when a secret key is put where the publishable one goes.
- Products and services the business hides from clients never reach a publishable key or the widgets.
- Put your own authentication in front of every server route that uses the secret key, and return only the fields the page needs.

## Coming from WordPress

The components are the [Requiply WordPress plugin](https://wordpress.org/plugins/requiply-rental-booking/)'s shortcodes, and carts and checkout work the same way:

| WordPress shortcode | Nuxt |
| --- | --- |
| `[requiply_button id="..."]` | `<RequiplyBookButton item="..." />` |
| `[requiply_card id="..."]` | `<RequiplyProductCard item="..." />` |
| `[requiply_list]` | `<RequiplyProductList />` |
| `[requiply_datepicker]` | `<RequiplyDatePicker />` |
| `[requiply_cart_button]` | `<RequiplyCartButton />` |
| `[requiply_account_links]` | `<RequiplyAccountLinks />` |
| `[requiply_location location="kyiv"]` | `<RequiplyLocation location="kyiv" />` |

## Building with an AI coding agent

The [`requiply-nuxt` agent skill](https://github.com/Zafiiovskiy/requiply-skills/tree/main/requiply-nuxt) teaches Claude Code and other agents this module: key safety, which component fits which page, SEO product pages, aligned custom cards, theming, and how to check the result. Copy the folder into your project's `.claude/skills/`.

## Development

```bash
# from the repository root
npm install

# in packages/nuxt
npm run dev:prepare   # stub build and types
npm run dev           # playground
npm run lint
npm run test
npm run test:types
```

The playground reads `playground/.env` (see `.env.example`). `REQUIPLY_ORG`, `REQUIPLY_API_URL` and `REQUIPLY_PORTAL_URL` point it at another booking page; `REQUIPLY_PLAYGROUND_THEME=off` shows the widgets without the demo theme, and `/showcase` renders the images in this README.

## License

[MIT](https://github.com/Requiply/RequiplyNPM/blob/main/packages/nuxt/LICENSE)

<br>

<p align="center">
  <a href="https://requiply.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/requiply-logo-white.svg">
      <img src="https://raw.githubusercontent.com/Requiply/RequiplyNPM/main/packages/nuxt/docs/images/requiply-logo.svg" alt="Requiply" height="36">
    </picture>
  </a>
</p>
<p align="center"><sub>Rental and booking management for equipment, event, construction and sports rental businesses.</sub></p>
