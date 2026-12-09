# Changelog

## 0.5.0 (unreleased)

### Added

- Several pickup locations: `locationId` on `inventory.list()`, `inventory.getGroup()` (new third argument `params`), `availability.items()`, `availability.calendar()`, `bundles.list()`, `bundles.get()`, `pricing.quote()` and `bookings.create()`, for rental businesses on Scale with several locations. Every other business ignores it.
- `availableByLocation` on inventory items, item group details and bundles, `locationId` on calendar days, `locationSupply` on quotes, `locationId` and `locationName` on created bookings, booking lists and booking details (multi-location businesses only).
- `isPickup` on `org.info()` and `org.summary()` locations; for multi-location businesses `isDefault` is the default pickup location and archived locations are left out.
- `RequiplyErrorReason` values `invalid_location` and `no_location_supplies` (a `409` with `data.locations`, each location's shortages).

## 0.4.0

Brings the SDK in line with the Requiply public API v1 as of 2026-11-29.

### Added

- `isSecretKey()` and `isPublishableKey()`: tell `rq_sk_` and `rq_pk_` keys apart, e.g. to keep a secret key out of browser bundles.
- `inventory.updateUnit()` (secret keys): edit a unit by id or unit code: serial number, status (`onMaintenance`, or `available` for a lost unit) and custom fields, with `dryRun`.
- `reports.profit()` (secret keys): revenue, expenses and profit per product, service and subrental, with the previous period, as the Analytics page counts them. Filter one product with `itemGroupId`.
- `reports.itemPerformance()` (secret keys): one product's revenue, expenses, profit, utilization and rank against the previous period, a day, week or month series, per-unit workload, top clients, products booked with it, its bookings and upcoming demand.
- `slug` on inventory items (`inventory.list()`) and item group details (`inventory.getGroup()`): names the product on websites, e.g. in embed placeholders such as `<div class="requiply-button" data-item="slug">`.
- `inventory.list({ slugs })`: lists only the products with these slugs, e.g. to render a product page from its URL.
- `unlimited` on inventory items and item group details: true for a partner (subrental) product without a cap, whose quantities read 1000000 and are not a real count.
- `ids` on `inventory.list()`: only these product ids, as an array or a comma-separated string.
- `description` and `bundles[].choiceGroups` on item group details.
- Bundle choice groups: `choiceGroups` and `fixedAvailableQuantity` on bundles, `isMain` and `discountPercent` on every part (plus the part's `price` rule for secret keys), `visibleToClients` on bundles for secret keys, and `choices` on bundle lines of `pricing.quote()` and `bookings.create()`.
- `saleGrossTotal`, `saleDiscountAmount`, `partPricing` and per-part `discountPercent` on quoted bundles (`lineBundles`).
- `customFields` on `bookings.create()`: booking custom field values, checked by the same rules as the app.
- `reason: 'unavailable'` and `unavailableGroups` on refused bookings, naming the products short of stock with the units requested and free.
- `adjustment` and `rentedIn` (units rented in from partners) on booking details.
- `description` on services, and `visibleToClients` for secret keys.
- `parentId` on categories.
- `timeZone`, `totals.standaloneSalesRevenue` and `totals.standaloneSalesCount` in `reports.revenue()`.
- More `RequiplyErrorReason` values: `client_contact_required`, `client_fields_required`, `invalid_client_field`, `invalid_client_email`, `invalid_client_phone`, `invalid_custom_field`, `custom_fields_required`, `invalid_inventory_edit`, `record_not_found`.

### Fixed

- Every request failed in browsers with "Illegal invocation": the client called the global `fetch` as its own method. It is now called detached, as browsers require. Node was not affected.

### Changed

- `inventory.updateGroup()` edits the whole product form except photos: name, description, category, base price and billing unit, pricing tiers, deposit, full price, VAT rate, label, client visibility, subrental terms and custom fields, with `dryRun`. Every field is optional. The response adds `sku`, the other product fields, `changes`, `warnings` and `applied`.
- `RequiplyError.reason` falls back to the error's `data.code`, which the API sends for client, custom field and inventory edit checks.
- `reason` on `BookingRefused` gains `unavailable`; an exhaustive `switch` over it needs the new case.

### API behavior

- `sales.create()` accepts publishable keys while the organization sells to customers: the sale needs `clientId` or `client`, a payment method customers may pick and stock on hand, and `soldAt` stays secret-key only.
- With a publishable key, `bookings.create()` may create a regular booking (not a request) when the organization lets its customer assistant book straight away, with a payment method customers may pick. Otherwise it still answers `403` with reason `request_only`.
- Only `pickup` is a supported delivery type for now: `org.info()` and `org.summary()` list only it, and `bookings.create()` answers `400` for `delivery`.
- `clients.lookup()` by email or phone returns every client sharing it in `matches`, newest first, when more than one does.
- New clients from `clients.create()`, `bookings.create()` and `sales.create()` need an email or a phone and the details the organization requires; an existing client is matched by email ignoring case, or by the phone's national number.
- `availability.calendar()` reports the organization's calendar days and the most units held at once each day, counting units still out after their booking ended until they are returned; `availabilityStatus` is `fully-reserved` or `partly-reserved`. Partner products never appear.
- `inventory.list()` with dates reads date-times without an offset in the organization's timezone, as `availability.items()`, `pricing.quote()` and `bookings.create()` do.
- Partner (subrental) products are listed like own products while the organization's subrentals feature is on.
- Publishable keys never list services hidden from clients, and `pricing.quote()` and `bookings.create()` answer `404` for one.
- `inventory.list()` with `category` also matches its subcategories (now documented in the types).
- `reports.revenue()` and the other booking reports count bookings by their end date by default, as the Analytics page does, and revenue includes goods sold without a booking.

## 0.3.0

### Added

- `inventory.updateGroup()` (secret keys): show or hide a rental product for clients with `{ visibleToClients }`. A hidden product drops off the client portal, website embed, booking widget, customer assistant and publishable-key reads, while staff, secret keys and bundles can still book it. The API answers `400` when `visibleToClients` is not a boolean and `404` for an unknown, archived or for-sale product.
- `visibleToClients` on inventory items (`inventory.list()`, `availability.items()`) and on item group details (`inventory.getGroup()`).
- `holidays` in `org.info()`.

### API behavior

- Publishable keys never see products hidden from clients. `inventory.list()`, `availability.items()` and `availability.calendar()` leave them out, and `inventory.getGroup()`, `pricing.quote()` and `bookings.create()` answer `404` for one picked on its own. A hidden product inside a bundle still books.

## 0.2.1

### Added

- `bundles.list()` and `bundles.get()`: fixed sets of products booked together with one discount.
- `bundles` on `pricing.quote()` and `bookings.create()`; `items` may be empty when bundles are sent.
- `bundleDiscountAmount` and `lineBundles` in quotes, and `bundles` on item group details.

## 0.2.0

Brings the SDK in line with the Requiply public API v1.

### Breaking changes

- `RequiplyError.code` is removed; it was never set. Use `reason`, the machine-readable reason the API sends (for example `out_of_stock`), and `data` for the extra fields that come with it.
- The `idempotencyKey` request option is removed. The API does not deduplicate requests, so retrying `bookings.create()` or `sales.create()` can create a second record.
- `BookingCreateResponse` is now a union of `BookingCreated` and `BookingRefused`. Check `success` before reading `reservationId`.
- `BookingCreateInput` requires `paymentType` unless `asRequest` is `true`, matching the API's validation.
- With a publishable key, `bookings.create()` must send `asRequest: true`; otherwise the API answers `403` with reason `request_only`.

### Added

- `saleItems.list()`, `saleItems.get()`, `sales.list()`, `sales.get()` and `sales.create()`.
- `saleLines` on `pricing.quote()` and `bookings.create()`, and the matching `saleSubtotal` and `lineSaleItems` in quotes.
- Booking adjustments: `adjustment` on quotes and bookings, with `discountableSubtotal`, `discountAmount`, `adjustment` and `adjustmentAmount` in quotes.
- `allowOutsideWorkingHours` on `bookings.create()` (secret keys).
- `reason` and `minimumDuration` on refused bookings.
- `workingHours` in `org.info()`.
- `saleItems` and `saleId` on booking details.
- `excludeFromDiscounts` on services and `excludedFromDiscount` on quoted services.
- `stillOutUnits` on overdue report entries.
- `stripe` as a payment method.

### Fixed

- Constructing a client without an `apiKey` now throws `Requiply apiKey is required` instead of a `TypeError` about `trim`.

## 0.1.2

- Default API origin is `https://api.requiply.com`.
