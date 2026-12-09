# @requiply/api-sdk

Build custom equipment rental websites, booking flows, and rental business apps with Requiply's public API.

`@requiply/api-sdk` is the official framework-agnostic TypeScript SDK for Requiply, a rental management platform for equipment rental companies, construction rental businesses, event and party rental companies, sports and outdoor rental shops, and other businesses that rent inventory online.

Use this package to create a rental storefront or custom app with ease: show inventory, check availability, generate rental quotes, accept booking requests, manage customers, and connect your website to Requiply. It works in Next.js, Nuxt, Node.js, serverless functions, and modern browsers.

- Website: [requiply.com](https://requiply.com)
- Documentation: [Requiply Developer Docs](https://requiply.gitbook.io/requiply-docs/knowledge/developer-documentation/developer-docs)
- Register: [app.requiply.com/register](https://app.requiply.com/register)

## Who this is for

This SDK is built for developers, freelancers, and agencies creating rental websites or rental apps for:

- Construction equipment rental businesses
- Tool and machinery rental companies
- Event and party rental companies
- Sports, outdoor, and recreation rental shops
- Local rental businesses that need online booking, availability, quotes, and inventory search

You need a Requiply account to use this package with real rental inventory and API keys. After you create an account, you can connect your Requiply rental catalog to a custom website, marketplace-style rental experience, booking form, customer portal, or internal operations app.

## Install

```bash
npm install @requiply/api-sdk
```

## Quick start

1. Create a Requiply account at [app.requiply.com/register](https://app.requiply.com/register).
2. Add your rental inventory, categories, pricing, and availability in Requiply.
3. Create an API key from your Requiply account.
4. Install `@requiply/api-sdk` in your website or app.
5. Use the SDK to build catalog pages, availability search, rental quotes, booking requests, and admin workflows.

## Server usage

Use a secret key only in server code.

```ts
import { RequiplyClient } from '@requiply/api-sdk';

const requiply = new RequiplyClient({
  apiKey: process.env.REQUIPLY_SECRET_KEY!,
});

const { bookings } = await requiply.bookings.list({
  dateFrom: '2026-07-01',
  dateTo: '2026-07-31',
});
```

## Storefront usage

Publishable keys can be used for public catalog, availability, quote, and booking-request flows.

```ts
const requiply = new RequiplyClient({
  apiKey: 'rq_pk_live_...',
});

const inventory = await requiply.inventory.list({
  startDate: '2026-07-01',
  endDate: '2026-07-03',
});

const quote = await requiply.pricing.quote({
  startDate: '2026-07-01',
  endDate: '2026-07-03',
  items: [{ groupId: inventory.items[0].id, quantity: 1 }],
});
```

Products and services the rental business hides from clients never reach a publishable key. Secret-key resources include booking administration, clients, reports, inventory edits, inventory status, and organization summaries. The client rejects `rq_sk_` keys in browser environments unless explicitly overridden.

`isSecretKey()` and `isPublishableKey()` tell the two kinds apart, for example to keep a secret key out of a browser bundle:

```ts
import { isPublishableKey } from '@requiply/api-sdk';

if (!isPublishableKey(publicKey)) {
  throw new Error('Only a publishable Requiply key may be exposed to the browser');
}
```

## What you can build

- A custom equipment rental website with searchable inventory and online booking requests
- A construction rental catalog with date-based availability and rental quote generation
- An event and party rental storefront for tents, tables, chairs, staging, decor, and services
- A sports and outdoor rental booking app for bikes, kayaks, skis, camping gear, and recreation equipment
- A customer portal, internal dashboard, or agency-built integration for a rental business

## Resources

| Resource | Publishable and secret keys | Secret keys only |
| --- | --- | --- |
| `org` | `info()` | `summary()` |
| `categories`, `services` | `list()` | |
| `inventory` | `list()`, `getGroup()` | `updateGroup()`, `updateUnit()`, `status()` |
| `bundles` | `list()`, `get()` | |
| `availability` | `calendar()`, `items()` | |
| `pricing` | `quote()` | |
| `bookings` | `create()` | `list()`, `get()`, `addNote()` |
| `clients` | | `lookup()`, `create()` |
| `saleItems` | `list()`, `get()` | |
| `sales` | `create()` | `list()`, `get()` |
| `reports` | | `revenue()`, `bookingsSummary()`, `utilization()`, `topItems()`, `topClients()`, `outstanding()`, `overdue()`, `pipeline()`, `profit()`, `itemPerformance()` |

A secret-only method called with a publishable key answers `403`. Publishable keys reach sale items and `sales.create()` only while the organization sells to customers.

Every method accepts request options as its final argument: an abort `signal` and custom `headers`.

## Creating bookings

A regular booking needs a `paymentType`; a booking request (`asRequest: true`) waits for staff approval and needs none. A publishable key creates regular bookings only when the rental business lets customers book straight away, and otherwise must send `asRequest: true`. A booking the rental business cannot accept, for example because the items are taken or the pickup falls outside working hours, resolves with `success: false` instead of throwing, so check it before using the booking ids. `reason` says why: `unavailable` (with `unavailableGroups`), `working_hours` or `minimum_duration`.

```ts
const result = await requiply.bookings.create({
  startDate: '2026-07-01T09:00',
  endDate: '2026-07-03T18:00',
  items: [{ groupId: 'camera-kit', quantity: 1 }],
  deliveryType: 'pickup',
  paymentType: 'payOnPickup',
  client: { name: 'Olena', email: 'olena@example.com' },
  customFields: { event_name: 'Wedding' },
});

if (result.success) {
  console.log('Booking', result.reservationOrgId, result.paymentUrl);
} else {
  console.log('Refused:', result.message, result.reason, result.minimumDuration?.earliestReturn);
}
```

`org.info()` returns the organization's `workingHours` and `holidays`, so a booking form can offer valid pickup and return times up front. Only `pickup` is a supported `deliveryType` for now.

Bundles with choice groups let the customer pick a part of the kit. Send the `groupId` of each picked option in `choices`; without it every group takes its default option:

```ts
const { bundle } = await requiply.bundles.get(bundleId);

await requiply.pricing.quote({
  startDate: '2026-07-01',
  endDate: '2026-07-03',
  items: [],
  bundles: [{ bundleId: bundle.id, quantity: 1, choices: [bundle.choiceGroups[0].options[1].groupId] }],
});
```

Partner (subrental) products are listed like own products. When `unlimited` is true their quantities are not a real count, so show them as available without a number.

## Several pickup locations

A rental business on the Scale plan with several locations counts stock per pickup location, and a booking is picked up and returned at ONE location that can supply all of it. `org.info()` lists its locations with `isPickup` and `isDefault` (the default pickup location). Pass `locationId` to `inventory.list()`, `inventory.getGroup()`, `availability.items()`, `availability.calendar()`, `bundles.list()`, `bundles.get()`, `pricing.quote()` and `bookings.create()`; leave it out (or send `'any'`) to let any one location count. Quantities are then the chosen location's, or the most one location has, never a sum across locations, and `availableByLocation` gives every location's number. Every other business ignores `locationId` and gets the same answers as before.

```ts
const { locations } = await requiply.org.info();
const pickup = locations.filter((location) => location.isPickup);

const quote = await requiply.pricing.quote({ startDate, endDate, items, locationId: 'any' });
console.log(quote.locationSupply?.chosenLocationId); // where it would be booked

try {
  const booking = await requiply.bookings.create({ startDate, endDate, items, deliveryType: 'pickup', asRequest: true, locationId: pickup[0].id });
  if (booking.success) console.log('Booked at', booking.locationName);
} catch (error) {
  if (error instanceof RequiplyError && error.reason === 'no_location_supplies') {
    console.log(error.data?.locations); // each location with the products it is short of
  }
}
```

## Editing products and units

`inventory.updateGroup()` edits a rental product the way the app's product form does, photos aside: name, description, category, price, pricing tiers, deposit, VAT rate, label, client visibility, subrental terms and custom fields. Reference fields take an id or the exact name. Send `dryRun: true` to see the `changes` and `warnings` without saving:

```ts
const preview = await requiply.inventory.updateGroup(groupId, { basePrice: 120, dryRun: true });
console.log(preview.changes, preview.warnings);
```

`inventory.updateUnit()` edits one unit by id or unit code: its serial number, custom fields, and status (`onMaintenance` opens a maintenance task; `available` returns a lost unit to stock).

### Hiding products from clients

Every rental product carries `visibleToClients`. A hidden product stays bookable by staff, secret keys and bundles, but drops off the client portal, website embed, booking widget and customer assistant. Publishable keys never see it: lists leave it out, and `inventory.getGroup()`, `pricing.quote()` and `bookings.create()` answer `404` when it is picked on its own rather than inside a bundle. Change it from the server with a secret key:

```ts
const { itemGroup } = await requiply.inventory.updateGroup(groupId, { visibleToClients: false });
```

Inventory items and item group details also carry `slug`, the name the product goes by on websites, for example in embed placeholders such as `<div class="requiply-button" data-item="slug">`. Look a product up by it with `inventory.list({ slugs: ['festival-tent'] })`.

## Selling equipment

Organizations with Sales on can sell products alongside rentals. Pass `saleLines` to `pricing.quote()` and `bookings.create()` to sell goods with a booking, or use `sales.create()` for a standalone sale. Publishable keys can browse `saleItems` and buy them only while the organization sells to customers: never beyond the stock on hand, and a standalone sale needs a client and a payment method customers may pick.

```ts
const { items } = await requiply.saleItems.list({ search: 'gloves' });

const { sale, payment } = await requiply.sales.create({
  lines: [{ saleItemId: items[0].id, quantity: 2 }],
  client: { email: 'olena@example.com' },
  paymentMethod: 'monobank',
});
```

## Errors

Failed requests throw `RequiplyError` with the HTTP `status`, the API `message`, a machine-readable `reason` when the API gives one (for example `out_of_stock`, `selling_disabled` or `client_contact_required`), extra `data` such as `availableQuantity`, and `retryAfter` seconds on rate limits.

```ts
import { RequiplyError } from '@requiply/api-sdk';

try {
  await requiply.pricing.quote(input);
} catch (error) {
  if (error instanceof RequiplyError && error.reason === 'out_of_stock') {
    console.log('Only', error.data?.availableQuantity, 'left');
  }
}
```

## Common use cases

### Show available rental inventory

Use `inventory.list()` with rental dates to display equipment, party rentals, tools, vehicles, or outdoor gear that customers can request online.

### Generate rental quotes

Use `pricing.quote()` to calculate rental pricing for selected inventory, quantities, dates, and services before creating a booking request.

### Create booking requests

Use `bookings.create()` to send customer rental requests from your website into Requiply, where the rental business can manage follow-up, confirmation, fulfillment, and reporting.

### Build private rental business tools

Use secret-key methods on the server to manage bookings, clients, reports, inventory status, and organization data for dashboards, portals, and back-office tools. `reports.profit()` and `reports.itemPerformance()` return the same figures as the Analytics page:

```ts
const { summary, entries } = await requiply.reports.profit({ rankBy: 'profit', limit: 5 });
const tent = await requiply.reports.itemPerformance({ itemGroupId: tentGroupId, dateFrom: '2026-11-01' });
```

## Framework adapters

Using Nuxt? [`@requiply/nuxt`](https://www.npmjs.com/package/@requiply/nuxt) wraps this client: `useRequiply()` with the publishable key in pages, `useRequiplyServer(event)` with the secret key in server routes, plus booking widget components. Framework packages stay thin: endpoint behavior, errors and contracts are owned by this package.

## FAQ

### Do I need a Requiply account?

Yes. You need a Requiply account to create API keys and manage the rental inventory, pricing, availability, customers, and bookings that your website or app connects to.

### Can I use this for a custom rental website?

Yes. The SDK is designed for custom rental websites, storefronts, booking forms, customer portals, and internal rental business apps.

### Can agencies and freelancers use this for client projects?

Yes. Agencies and freelancers can use Requiply and this SDK to build websites and applications for equipment rental, construction rental, party rental, event rental, sports rental, outdoor rental, and other rental businesses.
