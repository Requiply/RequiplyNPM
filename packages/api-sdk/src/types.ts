export type QueryValue = string | number | boolean | null | undefined;

export interface RequiplyRequestOptions {
  signal?: AbortSignal;
  headers?: HeadersInit;
}

export interface RequiplyClientOptions {
  apiKey: string;
  /** API origin. Defaults to https://api.requiply.com. */
  baseUrl?: string;
  fetch?: typeof globalThis.fetch;
  headers?: HeadersInit;
  dangerouslyAllowSecretKeyInBrowser?: boolean;
}

/**
 * Machine-readable reasons the API puts on refused requests (`data.reason`, or
 * `data.code` for client, custom field and inventory edit checks). Branch on
 * `RequiplyError.reason`; new reasons may be added, so keep a fallback.
 */
export type RequiplyErrorReason =
  | 'request_only'
  | 'out_of_stock'
  | 'selling_disabled'
  | 'feature_disabled'
  | 'invalid_lines'
  | 'invalid_payment'
  | 'payment_method_unavailable'
  | 'client_email_required'
  | 'duplicate_line'
  | 'sale_item_not_found'
  | 'sale_item_archived'
  | 'sale_not_found'
  | 'sale_cancelled'
  | 'sale_on_booking'
  | 'not_found'
  | 'stale'
  | 'client_contact_required'
  | 'client_fields_required'
  | 'invalid_client_field'
  | 'invalid_client_email'
  | 'invalid_client_phone'
  | 'invalid_custom_field'
  | 'custom_fields_required'
  | 'invalid_inventory_edit'
  | 'record_not_found'
  | 'invalid_location'
  | 'no_location_supplies'
  | (string & {});

export type PaymentMethod = 'payOnPickup' | 'monobank' | 'liqpay' | 'wayforpay' | 'stripe';

export interface PaymentRedirect {
  kind: 'url' | 'post_form';
  url: string;
  fields?: Record<string, string>;
}

export type BookingAdjustmentType = 'units' | 'percent' | 'amount';

/**
 * Manual booking adjustment: a period delta (`units`), a percentage of the
 * total (`percent`, -100 to 100) or a flat amount in the org currency
 * (`amount`). Signed. Secret keys only, and only when the organization has
 * adjustments on and allows the type.
 */
export interface BookingAdjustment {
  type: BookingAdjustmentType;
  value: number;
  reason?: string | null;
}

export type WorkingDay =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface WorkingHours {
  day: WorkingDay;
  /** `HH:mm`, in the organization's timezone. */
  startTime: string;
  /** `HH:mm`, in the organization's timezone. */
  endTime: string;
  isWorkingDay: boolean;
}

/**
 * A named date or period that differs from the weekly working hours: closed
 * when `workingHours` is null or absent, otherwise open with those hours
 * instead of the weekday's.
 */
export interface OrgHoliday {
  name: string;
  /** First day, `YYYY-MM-DD` in the organization's timezone. */
  startDate: string;
  /** Last day, inclusive, `YYYY-MM-DD` in the organization's timezone. */
  endDate: string;
  /** Repeats on the same month and day every year from `startDate` on. */
  repeatsYearly: boolean;
  /** Special hours of these days; `null` or absent when the organization is closed on them. */
  workingHours?: {
    /** `HH:mm`, in the organization's timezone. */
    startTime: string;
    /** `HH:mm`, in the organization's timezone. */
    endTime: string;
    /** Separate pickup and return times, like a weekly day's periods. */
    periods?: Array<{ startTime: string; endTime: string; type: "pickup" | "return" | "pickup_and_return" }>;
  } | null;
}

export interface PublicV1PricingTier {
  fromUnit: number;
  toUnit: number | null;
  amount: number;
}

export interface PublicV1InventoryItem {
  id: string;
  name: string;
  /**
   * Names the product on websites, e.g. in embed placeholders such as
   * `<div class="requiply-button" data-item="slug">`. Null only when it could not be read.
   */
  slug: string | null;
  sku: string;
  /** Always null in lists; `inventory.getGroup()` returns the description. */
  description: string | null;
  itemType: 'property' | 'equipment';
  priceType: 'day' | 'hour' | 'month' | 'quote';
  basePrice: number;
  currency: string;
  imageUrl: string | null;
  /** Always null from `availability.items()`; read it from `inventory.list()` or `inventory.getGroup()`. */
  categoryId: string | null;
  /**
   * Units the business can supply. For a product rented in from a partner it is
   * the cap per booking, or 1000000 when it has no cap (see `unlimited`).
   */
  totalQuantity: number;
  /** Units free for the requested dates; `totalQuantity` without dates. */
  availableQuantity: number;
  /**
   * True for a partner product without a cap: any quantity can be booked, and
   * the quantities (1000000) are not a real count, so show it as available
   * without a number. False for own stock and capped partner products.
   */
  unlimited: boolean;
  pricingTiers: PublicV1PricingTier[];
  /** False when the product is hidden from clients. Publishable keys only ever get `true`. */
  visibleToClients: boolean;
  /**
   * Multi-location businesses only (absent otherwise): every pickup location's number by
   * location id, free for the requested dates or units held there without dates; null for a
   * partner product. `totalQuantity` and `availableQuantity` are then the chosen location's,
   * or for `'any'` the most ONE location has: stock never adds up across locations, since one
   * location supplies a booking.
   */
  availableByLocation?: Record<string, number> | null;
}

export interface InventoryListParams {
  /** Category id; matches its subcategories too. */
  category?: string;
  search?: string;
  /** Lists only these product ids (up to 1000), still only the ones the key may see. */
  ids?: string | string[];
  /** Lists only the products with these slugs (up to 1000), e.g. the one a product page URL names. */
  slugs?: string | string[];
  /** Pass with `endDate` to get availability for the period. */
  startDate?: string;
  endDate?: string;
  /** 1-100. Defaults to 25. */
  limit?: number;
  cursor?: string;
  /**
   * Multi-location businesses (Scale with several locations): the pickup location to count
   * stock at, an id from `org.info()` `locations` with `isPickup`, or `'any'` / omitted for
   * the best single location. Ignored by every other business.
   */
  locationId?: string;
}

export interface InventoryListResponse {
  items: PublicV1InventoryItem[];
  nextCursor: string | null;
}

export interface PublicV1ItemImage {
  url: string;
  isDefault: boolean;
}

export interface PublicV1ItemGroupDetail {
  id: string;
  name: string;
  /**
   * Names the product on websites, e.g. in embed placeholders such as
   * `<div class="requiply-button" data-item="slug">`.
   */
  slug: string | null;
  sku: string;
  /** The product description as the booking page shows it; null when there is none. */
  description: string | null;
  itemType: 'property' | 'equipment';
  priceType: 'day' | 'hour' | 'month' | 'quote';
  basePrice: number;
  currency: string;
  categoryId: string | null;
  categoryName: string | null;
  images: PublicV1ItemImage[];
  /** Units the business can supply; for a partner product its cap per booking, or 1000000 without a cap. */
  totalQuantity: number;
  /** True for a partner product without a cap; `totalQuantity` is then not a real count. */
  unlimited: boolean;
  pricingTiers: PublicV1PricingTier[];
  /** False when the product is hidden from clients. A publishable key gets a 404 for such a group instead. */
  visibleToClients: boolean;
  /**
   * Multi-location businesses only (absent otherwise): units held at each pickup location by
   * location id; null for a partner product. `totalQuantity` is then the chosen location's,
   * or the most one location holds.
   */
  availableByLocation?: Record<string, number> | null;
  /** Bookable bundles containing this group; empty when the organization offers none to this key. */
  bundles: Array<{
    id: string;
    name: string;
    discountPercent: number;
    /** Parts the customer picks in the kit, with their option names; empty for a fixed bundle. */
    choiceGroups: Array<{ name: string; required: boolean; options: string[] }>;
  }>;
}

export interface ItemGroupResponse {
  itemGroup: PublicV1ItemGroupDetail;
}

export interface ItemGroupParams {
  /**
   * Multi-location businesses (Scale with several locations): the pickup location to count
   * stock at, an id from `org.info()` `locations` with `isPickup`, or `'any'` / omitted for
   * the best single location. Ignored by every other business.
   */
  locationId?: string;
}

/** A record a product points at. */
export interface PublicV1InventoryReference {
  id: string;
  name: string;
}

/** A field an edit changes. Custom fields read `customFields.<key>`. */
export interface PublicV1FieldChange {
  field: string;
  before: unknown;
  after: unknown;
}

/**
 * Changes to a rental product; absent fields stay as they are. Reference fields
 * (`categoryId`, `pricingTierGroupId`, `vatRateId`, `labelId`,
 * `subrentalSupplierId`) take an id or the exact name, and `null` clears one
 * (not the category). Photos, the SKU and units are managed in the app.
 */
export interface ItemGroupUpdateInput {
  name?: string;
  /** Plain text with line breaks, at most 10000 characters; `null` clears it. */
  description?: string | null;
  categoryId?: string;
  basePrice?: number;
  priceType?: 'day' | 'hour' | 'month';
  pricingTierGroupId?: string | null;
  depositAmount?: number | null;
  fullPrice?: number | null;
  vatRateId?: string | null;
  labelId?: string | null;
  /**
   * False hides the product from the client portal, website, booking widget, customer
   * assistant and publishable keys. Staff, secret keys and bundles can still book it.
   */
  visibleToClients?: boolean;
  /** Subrental products only. */
  subrentalSupplierId?: string | null;
  /** Subrental products only. */
  subrentalCost?: number | null;
  /** Subrental products only. */
  subrentalQuantityLimit?: number | null;
  /** Custom field values keyed by field key, field name or configuration id; `null` clears one. */
  customFields?: Record<string, unknown>;
  /** True checks the edit and returns what it would change without saving. */
  dryRun?: boolean;
}

export interface ItemGroupUpdateResponse {
  /** The product after the edit, or as it would be after a dry run. */
  itemGroup: {
    id: string;
    sku: string;
    name: string;
    description: string | null;
    category: PublicV1InventoryReference | null;
    basePrice: number;
    priceType: string;
    pricingTierGroup: PublicV1InventoryReference | null;
    depositAmount: number | null;
    fullPrice: number | null;
    vatRate: (PublicV1InventoryReference & { percent: number }) | null;
    label: PublicV1InventoryReference | null;
    visibleToClients: boolean;
    /** Subrental products only. */
    subrentalSupplier?: PublicV1InventoryReference | null;
    subrentalCost?: number | null;
    subrentalQuantityLimit?: number | null;
  };
  /** Only the fields that change. */
  changes: PublicV1FieldChange[];
  /** Side effects worth telling the user, e.g. that booking totals already made keep their prices. */
  warnings: string[];
  /** False for a dry run. */
  applied: boolean;
}

/** Changes to a unit; absent fields stay as they are. */
export interface UnitUpdateInput {
  /** `null` clears it. */
  serialNumber?: string | null;
  /**
   * `onMaintenance` takes the unit out of availability and opens a maintenance task;
   * `available` returns a lost unit to stock. Other moves are refused with a 400.
   */
  status?: 'onMaintenance' | 'available';
  /** Custom field values keyed by field key, field name or configuration id; `null` clears one. */
  customFields?: Record<string, unknown>;
  /** True checks the edit and returns what it would change without saving. */
  dryRun?: boolean;
}

export interface UnitUpdateResponse {
  unit: {
    id: string;
    /** The unit code. */
    sku: string;
    serialNumber: string | null;
    /** e.g. `available`, `onMaintenance`, `lost` or `archived`. */
    status: string;
    groupId: string;
    groupName: string;
  };
  changes: PublicV1FieldChange[];
  warnings: string[];
  /** False for a dry run. */
  applied: boolean;
}

export interface AvailabilityCalendarInput {
  startDate: string;
  /** On or after `startDate`, at most 366 days later. */
  endDate: string;
  /** Up to 200 item group ids. Omit for every group. */
  groupIds?: string[];
  /**
   * Multi-location businesses (Scale with several locations): the pickup location to count
   * stock at, an id from `org.info()` `locations` with `isPickup`, or `'any'` / omitted for
   * the best single location. Ignored by every other business.
   */
  locationId?: string;
}

/**
 * Booked units of one product on one of the organization's calendar days. A
 * product missing from a day is fully free that day; partner products never
 * appear, as they never count against stock.
 */
export interface PublicV1CalendarDay {
  /** `YYYY-MM-DD` in the organization's timezone. */
  date: string;
  groupId: string;
  groupName: string;
  totalQuantity: number;
  /**
   * The most units held at once that day, buffers included and units still out
   * after their booking ended counted until returned: the rule booking creation
   * checks. `totalQuantity - reservedQuantity` units are free for the whole day.
   */
  reservedQuantity: number;
  /** `fully-reserved` when no unit is free at some moment of the day, otherwise `partly-reserved`. */
  availabilityStatus: string | null;
  /**
   * Multi-location businesses only: the pickup location the numbers are counted at (the chosen
   * one, or for `'any'` the one with the most free units that day).
   */
  locationId?: string;
}

export interface AvailabilityCalendarResponse {
  days: PublicV1CalendarDay[];
}

export interface AvailabilityItemsInput {
  startDate: string;
  endDate: string;
  search?: string;
  /** 1-100. Defaults to 25. */
  limit?: number;
  cursor?: string;
  /**
   * Multi-location businesses (Scale with several locations): the pickup location to count
   * stock at, an id from `org.info()` `locations` with `isPickup`, or `'any'` / omitted for
   * the best single location. Ignored by every other business.
   */
  locationId?: string;
}

export interface AvailabilityItemsResponse {
  items: PublicV1InventoryItem[];
  nextCursor: string | null;
}

export interface QuoteItem {
  groupId: string;
  quantity: number;
}

export interface QuoteService {
  serviceId: string;
}

export interface SaleLineInput {
  saleItemId: string;
  /** Whole units, above zero. */
  quantity: number;
}

export interface BundleLineInput {
  bundleId: string;
  /** Whole sets, above zero. */
  quantity: number;
  /**
   * The `groupId` of the option picked in each of the bundle's choice groups, at
   * most one per group. Absent: every group takes its default option. Present: an
   * optional group left out books nothing, a required one takes its default.
   */
  choices?: string[];
}

/**
 * Price of a bundle part inside the kit. `percent`: `value` is the share of the
 * product's price the kit charges (0 = included, 100 = full price). `price`:
 * `value` is the price per billing unit inside the kit.
 */
export interface BundlePartPrice {
  rule: 'percent' | 'price';
  value: number;
}

export interface PublicV1BundleComponent {
  groupId: string;
  name: string;
  sku: string;
  /** Units of the group one bundle contains. */
  quantity: number;
  basePrice: number;
  /** `quote` for equipment for sale, which is priced once rather than per period. */
  priceType: 'day' | 'hour' | 'month' | 'quote';
  imageUrl: string | null;
  /** Picking this product makes the bundle worth suggesting. A bundle may have several main parts. */
  isMain: boolean;
  /** Percent this part is discounted by inside the bundle: its own part price, else the bundle's percent. */
  discountPercent: number;
  /** Secret keys only: the part's price rule inside the kit; null charges the full price. */
  price?: BundlePartPrice | null;
}

/** One product the customer may pick for a part of the kit. */
export interface PublicV1BundleChoiceOption extends PublicV1BundleComponent {
  /** Preselected option of its group; booked when the line carries no `choices`. */
  isDefault: boolean;
  /** Whole sets this option alone allows for the requested dates; null without dates or when nothing limits it. */
  availableQuantity: number | null;
}

/** A part of a bundle the customer picks: one option, or none when the group is optional. */
export interface PublicV1BundleChoiceGroup {
  id: string;
  name: string;
  /** Exactly one option is booked; otherwise zero or one. */
  required: boolean;
  options: PublicV1BundleChoiceOption[];
}

/** A set of products booked together, each part at its price inside the kit. */
export interface PublicV1Bundle {
  id: string;
  name: string;
  description: string | null;
  /** What the default configuration saves against full prices, 0 to 100, computed from the part prices. */
  discountPercent: number;
  currency: string;
  /** Secret keys only: false keeps the bundle off customer-facing channels. */
  visibleToClients?: boolean;
  imageUrl: string | null;
  images: PublicV1ItemImage[];
  /** The default configuration: fixed components plus the default option of each choice group. */
  components: PublicV1BundleComponent[];
  /**
   * Parts the customer picks, in order; empty for a fixed bundle. Book a
   * configuration with `bundles: [{ bundleId, quantity, choices }]`.
   */
  choiceGroups: PublicV1BundleChoiceGroup[];
  /** Whole sets of the default configuration free for the requested dates; null without dates or when nothing limits the bundle. */
  availableQuantity: number | null;
  /** Whole sets the fixed components alone allow; null without dates or when nothing limits them. */
  fixedAvailableQuantity: number | null;
  /**
   * Multi-location businesses with dates only (absent otherwise): whole sets of the default
   * configuration each pickup location can supply on its own, by location id (null when
   * nothing limits it there).
   */
  availableByLocation?: Record<string, number | null>;
}

export interface BundlesListParams {
  /** Pass with `endDate` to get availability for the period. */
  startDate?: string;
  endDate?: string;
  /**
   * Multi-location businesses (Scale with several locations): the pickup location to count
   * stock at, an id from `org.info()` `locations` with `isPickup`, or `'any'` / omitted for
   * the best single location. Ignored by every other business.
   */
  locationId?: string;
}

export interface BundlesListResponse {
  bundles: PublicV1Bundle[];
}

export interface BundleResponse {
  bundle: PublicV1Bundle;
}

/** A bundle of a quote, priced for the period. */
export interface PublicV1QuoteLineBundle {
  id: string;
  bundleId: string | null;
  name: string;
  quantity: number;
  discountPercent: number;
  /** The bundled share of the component lines at full rate, sold items included. */
  grossTotal: number;
  /** `grossTotal * discountPercent / 100`; already inside `total`. */
  discountAmount: number;
  /** The bundled share of sold items at their sale price; 0 without sale components. */
  saleGrossTotal: number;
  /** The part of `discountAmount` that comes off the sold items rather than the rental lines. */
  saleDiscountAmount: number;
  /** Quantities are per bundle set; `discountPercent` is the part's own percent when it has a part price. */
  components: Array<{ groupId: string; name: string; quantity: number; discountPercent?: number }>;
  /** Some part carries its own price inside the kit, so `discountPercent` alone does not describe the bundle. */
  partPricing?: boolean;
}

export interface PricingQuoteInput {
  startDate: string;
  endDate: string;
  /** Lines outside any bundle; may be empty when `bundles` is set. */
  items: QuoteItem[];
  /** Bundles to book; their components are added to `items`. Needs the Bundles feature. */
  bundles?: BundleLineInput[];
  /** A publishable key may only pick services visible to clients; others answer `404`. */
  services?: QuoteService[];
  /** Applies the client's percentage discount. */
  clientId?: number;
  /** Secret keys only. `null` prices without one. */
  adjustment?: BookingAdjustment | null;
  /**
   * Equipment for sale sold with the booking, at the catalog price. Needs the
   * Sales feature; a publishable key also needs the organization to sell to
   * customers and cannot buy beyond the stock on hand.
   */
  saleLines?: SaleLineInput[];
  /**
   * Multi-location businesses: the pickup location to check (quote) or book at, an id from
   * `org.info()` `locations` with `isPickup`, or `'any'` / omitted for a location that can
   * supply the whole booking (the default pickup location first). A quote then reports
   * `locationSupply`; a booking no location can supply answers `409` with reason
   * `no_location_supplies` and `error.data.locations`. Ignored by every other business;
   * prices never depend on it.
   */
  locationId?: string;
}

/** A product a pickup location cannot fully supply for a booking's dates. */
export interface PublicV1LocationShortage {
  groupId: string;
  name: string;
  requested: number;
  /** Units free there for the dates, never below zero. */
  available: number;
}

/**
 * Which pickup locations of a multi-location business can supply a whole booking (items plus
 * bundle components). A booking is picked up at one location that has all of it.
 */
export interface PublicV1LocationSupply {
  /**
   * Where the booking goes: the requested location when it supplies everything; for `'any'`,
   * the default pickup location when it can, else the first that can. Null when none can.
   */
  chosenLocationId: string | null;
  locations: Array<{
    locationId: string;
    name: string;
    supplies: boolean;
    shortages: PublicV1LocationShortage[];
  }>;
}

export interface PublicV1QuoteLineItem {
  groupId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  unitCount: number;
  subtotal: number;
}

export interface PublicV1QuoteLineService {
  serviceId: string;
  name: string;
  subtotal: number;
  /** True when the service is billed in full regardless of the client discount. */
  excludedFromDiscount: boolean;
}

export interface PublicV1QuoteLineSaleItem {
  saleItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  stockOnHand: number;
  /** Stock after this sale; negative means the shelf count is behind. */
  stockAfter: number;
}

/** A quoted total split into net, VAT and gross, overall and per VAT rate. */
export interface PricingQuoteVat {
  net: number;
  vat: number;
  gross: number;
  rates: { id: string; name: string; percent: number; net: number; vat: number; gross: number }[];
}

export interface PricingQuoteResponse {
  currency: string;
  itemsSubtotal: number;
  servicesSubtotal: number;
  /** Part of the items and services subtotal the client discount applies to. */
  discountableSubtotal: number;
  discountPercentage: number;
  discountAmount: number;
  /** The adjustment the quote was priced with; null when none. */
  adjustment: BookingAdjustment | null;
  /** Signed money effect of a `percent` or `amount` adjustment; 0 for `units`. */
  adjustmentAmount: number;
  /** Includes `saleSubtotal`; before VAT charged on top and before the deposit. */
  total: number;
  /** VAT of `total` split by rate; null when the organization charges no VAT. `vat.gross` is the total with VAT. */
  vat: PricingQuoteVat | null;
  /** Refundable deposit the booking will hold. */
  depositAmount: number;
  /** Whether the deposit is collected with the booking payment (otherwise staff take it separately). */
  depositInPayments: boolean;
  /** What the client pays: `total`, plus VAT charged on top, plus the deposit when it is collected with the payment. */
  chargeAmount: number;
  lineItems: PublicV1QuoteLineItem[];
  lineServices: PublicV1QuoteLineService[];
  /** Net total of the sold items; already inside `total`, never discounted. */
  saleSubtotal: number;
  lineSaleItems: PublicV1QuoteLineSaleItem[];
  /** What the bundles save on their component lines; already inside `total`. 0 when none. */
  bundleDiscountAmount: number;
  /** Each bundle priced for the period. `lineItems` hold the merged quantities. */
  lineBundles: PublicV1QuoteLineBundle[];
  /** Multi-location businesses only (absent otherwise): which pickup locations can supply the booking. */
  locationSupply?: PublicV1LocationSupply;
}

interface BookingCreateFields extends PricingQuoteInput {
  /**
   * Matched by email (case ignored), then phone (by its national number), or
   * created. Needs an email or a phone, plus whatever client details the
   * organization requires for a new client. Ignored when `clientId` is set.
   */
  client?: {
    name?: string;
    lastName?: string;
    email?: string;
    phone?: string;
  };
  /**
   * Only `pickup` is accepted for now; see `supportedDeliveryTypes` in
   * `org.info()`. Other values answer `400`.
   */
  deliveryType: 'pickup' | 'delivery';
  /**
   * Allows a pickup or return outside the organization's working schedule.
   * Accepted with a secret key; publishable keys receive a 403.
   */
  allowOutsideWorkingHours?: boolean;
  /**
   * Booking custom field values keyed by field key, field name or configuration
   * id. Values must fit their fields, and values of fields hidden by their
   * conditions are not stored. A secret key may set any booking field and must
   * fill in the required ones; a publishable key may fill in only the fields of
   * the booking form. Nothing is checked or stored when omitted.
   */
  customFields?: Record<string, unknown>;
}

/**
 * A regular booking needs a `paymentType`. A booking request (`asRequest`)
 * waits for staff approval: it holds no inventory and sets up no payment.
 *
 * A publishable key may create a regular booking only when the organization
 * lets its customer assistant book straight away, and only with a payment
 * method customers may pick; otherwise it answers `403` with reason
 * `request_only`, and it must send `asRequest: true`.
 */
export type BookingCreateInput = BookingCreateFields & (
  | { asRequest?: false; paymentType: PaymentMethod }
  | { asRequest: true; paymentType?: PaymentMethod }
);

export interface BookingCreated {
  success: true;
  message?: string;
  reservationId: number;
  /** Booking number shown in the app. */
  reservationOrgId: number;
  totalCost: number;
  currency: string;
  /** Link to an online payment, for online payment methods. */
  paymentUrl?: string;
  paymentRedirect?: PaymentRedirect;
  isRequest: boolean;
  /** Multi-location businesses only: the pickup location the booking was made at. */
  locationId?: string;
  /** Multi-location businesses only: that location's name. */
  locationName?: string;
}

export interface BookingRefused {
  success: false;
  /** Why the booking was refused, e.g. items unavailable for the dates. */
  message?: string;
  totalCost: number;
  currency: string;
  /**
   * Booking rule the request broke, or `unavailable` when stock ran short;
   * absent for other refusals.
   */
  reason?: 'working_hours' | 'minimum_duration' | 'unavailable';
  /** Products short of stock for the requested dates, on an `unavailable` refusal. */
  unavailableGroups?: PublicV1UnavailableGroup[];
  minimumDuration?: {
    minimumDurationMinutes: number;
    requestedDurationMinutes: number;
    /** Earliest return for the requested pickup, local `YYYY-MM-DDTHH:mm` in `timeZone`. */
    earliestReturn: string;
    timeZone: string;
  };
}

/** A product a booking asked for more units of than are free for its dates. */
export interface PublicV1UnavailableGroup {
  groupId: string;
  name: string;
  requested: number;
  /** Units still free for the requested dates, never below zero. */
  available: number;
}

/** A refused booking resolves (HTTP 200) with `success: false`; check it before using the ids. */
export type BookingCreateResponse = BookingCreated | BookingRefused;

export interface BookingListParams {
  /** Reservation start date on or after (YYYY-MM-DD). */
  dateFrom?: string;
  /** Reservation start date on or before (YYYY-MM-DD). */
  dateTo?: string;
  /** Created at or after (ISO 8601). */
  createdFrom?: string;
  /** Created at or before (ISO 8601). */
  createdTo?: string;
  /** Comma-separated status names, case-insensitive, e.g. "Confirmed,Completed". */
  status?: string;
  clientId?: number;
  /** 1-200. Defaults to 50. */
  limit?: number;
  cursor?: string;
}

export interface PublicV1BookingListItem {
  id: number;
  reservationOrgId: number | null;
  startDate: string;
  endDate: string;
  createdAt: string;
  statusId: string | null;
  statusName: string | null;
  statusColor: string | null;
  clientId: number | null;
  clientName: string | null;
  clientLastName: string | null;
  clientEmail: string | null;
  clientPhone: string | null;
  totalCost: number | null;
  /** Multi-location businesses only: the booking's pickup location. */
  locationId?: string | null;
  /** Multi-location businesses only: that location's name. */
  locationName?: string | null;
}

export interface BookingListResponse {
  bookings: PublicV1BookingListItem[];
  nextCursor: string | null;
  currency: string;
}

export interface PublicV1Payment {
  id: string;
  amount: number;
  currency: string;
  method: string;
  provider: string | null;
  status: string;
  paymentUrl: string | null;
}

/**
 * Units a booking rents in from a partner. The client sees them as ordinary
 * items; `clientPrice` is what the client pays per unit and period, `cost` what
 * the partner charges.
 */
export interface PublicV1BookingRentedIn {
  subrentalId: string;
  /** The product, or null for a one-off row known only by `name`. */
  groupId: string | null;
  name: string;
  quantity: number;
  clientPrice: number;
  cost: number;
  priceType: string;
  supplierId: string | null;
  supplierName: string | null;
  /** Supplier order status: `planned`, `ordered`, `confirmed`, `received` or `returned`. */
  orderStatus: string;
}

export interface PublicV1BookingDetail {
  id: number;
  reservationOrgId: number | null;
  startDate: string;
  endDate: string;
  /**
   * The rental total charged, after pricing tiers, discounts and `adjustment`,
   * plus the net total of goods sold with the booking.
   */
  totalCost: number | null;
  /** The manual adjustment staff applied (signed: negative is a discount), already inside `totalCost`; null when none. */
  adjustment: BookingAdjustment | null;
  currency: string;
  statusId: string | null;
  clientId: number | null;
  createdAt: string;
  /** Own-stock lines. Units rented in from partners are in `rentedIn`. */
  items: Array<{ groupId: string; groupName: string; quantity: number }>;
  /** Units rented in from partners; their client price is inside `totalCost`. */
  rentedIn: PublicV1BookingRentedIn[];
  services: Array<{ serviceId: string; serviceName: string; price: number | null }>;
  payments: PublicV1Payment[];
  /**
   * Equipment for sale sold with the booking; empty when nothing was sold, Sales
   * is off or the caller may not view sales. The money stays in `totalCost` either way.
   */
  saleItems: PublicV1SaleLine[];
  /** The booking's sale record; null in the same cases `saleItems` is empty. */
  saleId: string | null;
  /** Multi-location businesses only: the booking's pickup location. */
  locationId?: string | null;
  /** Multi-location businesses only: that location's name. */
  locationName?: string | null;
}

export interface BookingDetailResponse {
  booking: PublicV1BookingDetail;
}

export interface BookingNoteResponse {
  noteId: string;
  reservationId: number;
  createdAt: string | null;
}

export interface ClientLookupInput {
  email?: string;
  phone?: string;
  /** Fuzzy search across name, last name, email and phone. Results come back in `matches`. */
  search?: string;
}

export interface PublicV1ClientSummary {
  id: number;
  name: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  discountPercentage: number;
}

export interface ClientLookupResponse {
  /** The match; for an email or phone lookup shared by several clients, the newest of them. Null with `search`. */
  client: PublicV1ClientSummary | null;
  /**
   * Fuzzy-search results when `search` was provided (up to 10). For an email or
   * phone lookup, every client sharing it, newest first, when more than one does
   * (`client` is the first); absent otherwise.
   */
  matches?: PublicV1ClientSummary[];
}

/**
 * An email or a phone is required. An existing client holding the email (case
 * ignored) or the phone (compared by its national number) is returned instead of
 * a duplicate; a new client must also carry the details the organization requires
 * (400 `client_fields_required`).
 */
export interface ClientCreateInput {
  name?: string;
  lastName?: string;
  email?: string;
  /** International E.164 format, e.g. +380951234567. */
  phone?: string;
}

export interface ClientCreateResponse {
  client: PublicV1ClientSummary;
  /** False when an existing client matched by email or phone was returned. */
  created: boolean;
}

export interface PublicV1Service {
  id: string;
  name: string;
  /** What the service is and how it works, written for customers. */
  description: string | null;
  price: number | null;
  priceType: string;
  /** When true the client's percentage discount is not applied to this service. */
  excludeFromDiscounts: boolean;
  /**
   * Secret keys only: false when the service is hidden from customer-facing
   * channels. Publishable keys never list hidden services.
   */
  visibleToClients?: boolean;
}

export interface ServicesListResponse {
  services: PublicV1Service[];
  currency: string;
}

export interface PublicV1Location {
  id: string;
  name: string;
  city: string;
  country: string;
  street: string | null;
  addressLine: string | null;
  /**
   * Multi-location businesses: the default pickup location (where a booking goes when no
   * location is chosen). Every other business: whether it is the pickup location.
   */
  isDefault: boolean;
  /**
   * Multi-location businesses only: clients can pick up and return here, so its id can be
   * passed as `locationId`. Archived locations are not listed for them.
   */
  isPickup?: boolean;
}

export interface OrgInfoResponse {
  id: string;
  name: string;
  description: string | null;
  email: string | null;
  currency: string;
  language: string;
  webUrlCode: string | null;
  logoUrlLight: string | null;
  logoUrlDark: string | null;
  timezone: string;
  /**
   * Weekly working days and hours in `timezone`. Pickups and returns must fall
   * inside them. An organization without saved settings is always open.
   */
  workingHours: WorkingHours[];
  /**
   * Dates the organization is closed. Pickups and returns cannot fall on them,
   * though a rental may span them. Past one-off holidays are left out.
   */
  holidays: OrgHoliday[];
  /** Only `pickup` for now. */
  supportedDeliveryTypes: Array<'pickup' | 'delivery'>;
  /** `payOnPickup` plus the organization's active Monobank, LiqPay and WayForPay integrations. */
  supportedPaymentMethods: PaymentMethod[];
  locations: PublicV1Location[];
}

export interface OrgSummaryResponse {
  organization: {
    id: string;
    name: string;
    description: string | null;
    email: string | null;
    tier: string | null;
    currency: string;
    language: string;
    timezone: string;
    webUrlCode: string | null;
    logoUrlLight: string | null;
    logoUrlDark: string | null;
    websiteBuilderEnabled: boolean;
    createdAt: string | null;
    trialEndsAt: string | null;
  };
  locations: PublicV1Location[];
  /** Only `pickup` for now. */
  supportedDeliveryTypes: Array<'pickup' | 'delivery'>;
  supportedPaymentMethods: PaymentMethod[];
  stats: {
    totalClients: number;
    totalItemGroups: number;
    totalItems: number;
    totalCategories: number;
    totalLocations: number;
    totalLifetimeBookings: number;
    bookingsActiveNow: number;
    bookingsUpcoming: number;
  };
}

export interface PublicV1Category {
  id: string;
  name: string;
  itemType: 'property' | 'equipment';
  /** Parent category; null at the top level. */
  parentId: string | null;
}

export interface CategoriesListResponse {
  /** Rental categories in the order the organization sorted them. */
  categories: PublicV1Category[];
}

export interface InventoryStatusParams {
  /** 1-500. Defaults to 100. */
  limit?: number;
}

export interface InventoryStatusResponse {
  asOf: string;
  totals: {
    totalUnits: number;
    unitsOnRent: number;
    unitsAvailable: number;
    activeBookingCount: number;
  };
  currentlyOut: Array<{
    reservationId: number;
    reservationOrgId: number | null;
    itemGroupId: string;
    itemGroupName: string;
    quantity: number;
    startDate: string;
    endDate: string;
    statusName: string | null;
    clientId: number | null;
    clientName: string | null;
    clientLastName: string | null;
  }>;
}

export interface PublicV1SaleItem {
  id: string;
  name: string;
  sku: string | null;
  /** Null for publishable keys. */
  barcode: string | null;
  categoryId: string | null;
  categoryName: string | null;
  imageUrl: string | null;
  /** Flat price per unit in the org currency. */
  salePrice: number;
  currency: string;
  /** Units on the shelf; can be negative when sales outran the recorded stock. */
  stockOnHand: number;
  /** Net cost per unit; null unless the caller may manage stock. */
  purchaseCost: number | null;
  isArchived: boolean;
}

export interface SaleItemsListParams {
  search?: string;
  /** Category id. */
  category?: string;
  /** Defaults to "active". Publishable keys always get active products. */
  filter?: 'active' | 'archived' | 'all';
  /** 1-100. Defaults to 25. */
  limit?: number;
  cursor?: string;
}

export interface SaleItemsListResponse {
  items: PublicV1SaleItem[];
  nextCursor: string | null;
}

export interface PublicV1SaleItemDetail extends PublicV1SaleItem {
  /** Sales figures are 0 for publishable keys. */
  soldUnits30d: number;
  revenue30d: number;
  soldUnitsTotal: number;
}

export interface SaleItemResponse {
  saleItem: PublicV1SaleItemDetail;
}

export interface PublicV1SaleLine {
  id: string;
  saleItemId: string;
  name: string;
  sku: string | null;
  quantity: number;
  returnedQuantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PublicV1SaleReturn {
  id: string;
  returnedAt: string;
  amount: number;
  note: string | null;
  lines: Array<{ saleLineId: string; quantity: number; restock: boolean; amount: number }>;
}

export interface PublicV1Sale {
  id: string;
  /** Sale number shown in the app. */
  saleOrgId: number | null;
  status: 'completed' | 'cancelled';
  soldAt: string;
  total: number;
  returnedTotal: number;
  /** `total` minus returns. */
  net: number;
  paidAmount: number;
  /** What a standalone sale still owes; 0 for booking sales, which are paid through the booking. */
  balance: number;
  paymentMethod: string | null;
  paidAt: string | null;
  note: string | null;
  currency: string;
  clientId: number | null;
  clientName: string | null;
  /** Set when the goods were sold with a booking. */
  reservationId: number | null;
  reservationOrgId: number | null;
  itemCount: number;
  itemsLabel: string;
}

export interface PublicV1SaleDetail extends PublicV1Sale {
  lines: PublicV1SaleLine[];
  returns: PublicV1SaleReturn[];
  /** The sale's own payments, or the booking's for a booking sale. */
  payments: PublicV1Payment[];
}

export interface SalesListParams {
  kind?: 'standalone' | 'booking';
  status?: 'completed' | 'cancelled';
  /** Only standalone sales that still owe money. */
  unpaid?: boolean;
  clientId?: number;
  /** Sold at or after (ISO 8601). */
  soldFrom?: string;
  /** Sold at or before (ISO 8601). */
  soldTo?: string;
  /** Sale number, client name, email or phone, item name or SKU. */
  search?: string;
  /** 1-100. Defaults to 25. */
  limit?: number;
  cursor?: string;
}

export interface SalesListResponse {
  sales: PublicV1Sale[];
  nextCursor: string | null;
  currency: string;
}

export interface SaleResponse {
  sale: PublicV1SaleDetail;
}

/**
 * A standalone sale. With a publishable key the organization must sell to
 * customers, the sale needs `clientId` or `client`, a payment method customers
 * may pick, and stock on hand for every line.
 */
export interface SaleCreateInput {
  /** Up to 100 lines, sold at the catalog price. */
  lines: SaleLineInput[];
  clientId?: number;
  /** Matched by email, then phone, or created; needs an email or a phone. Ignored when `clientId` is set. */
  client?: {
    name?: string;
    lastName?: string;
    email?: string;
    phone?: string;
  };
  /** Defaults to "payOnPickup". LiqPay needs a client with an email. */
  paymentMethod?: PaymentMethod;
  /** ISO 8601. Defaults to now. Secret keys only. */
  soldAt?: string;
  /** Up to 2000 characters. */
  note?: string;
}

export interface PublicV1StockWarning {
  saleItemId: string;
  name: string;
  stockOnHand: number;
  /** Stock after the sale; negative means the shelf count is behind. */
  after: number;
}

export interface SaleCreateResponse {
  sale: PublicV1SaleDetail;
  /** Products the sale took below zero stock. */
  stockWarnings: PublicV1StockWarning[];
  /** The pending charge the sale starts with; `paymentUrl` is set for online methods. */
  payment: PublicV1Payment | null;
}

export type RevenueDateField = 'startDate' | 'createdAt' | 'endDate';
export type RevenueGroupBy = 'day' | 'week' | 'month' | 'category' | 'status';

export interface RevenueReportParams {
  /** `YYYY-MM-DD`, included. Defaults to 30 days before `dateTo`. */
  dateFrom?: string;
  /** `YYYY-MM-DD` in the organization's timezone, included. Defaults to today there. */
  dateTo?: string;
  /** Defaults to `endDate`, as the Analytics page counts bookings. */
  dateField?: RevenueDateField;
  /** Defaults to `month`. */
  groupBy?: RevenueGroupBy;
  /** Defaults to true. */
  excludeCancelled?: boolean;
}

export interface RevenueReportResponse {
  currency: string;
  dateFrom: string;
  dateTo: string;
  dateField: RevenueDateField;
  groupBy: RevenueGroupBy;
  excludeCancelled: boolean;
  /** IANA timezone the calendar days were read in: the organization's. */
  timeZone: string;
  totals: {
    /** Bookings in the period plus goods sold without a booking in it. */
    totalRevenue: number;
    bookingCount: number;
    /** Booking revenue over the booking count; goods sold without a booking are left out. */
    avgOrderValue: number;
    /** Net goods sold without a booking (sold minus returned), dated by when they were sold. */
    standaloneSalesRevenue: number;
    standaloneSalesCount: number;
  };
  /**
   * Keys are stable: a period (`2026-05`), a status name, a category id, or
   * `uncategorized`, `services`, `subrentals`, `sales`, `standalone_sales`, `unsplit`.
   */
  breakdown: Array<{ key: string; label: string; revenue: number; bookingCount: number }>;
  /** How the figures were counted. */
  notes?: string[];
}

export interface BookingsSummaryParams {
  dateFrom?: string;
  dateTo?: string;
  dateField?: RevenueDateField;
}

export interface BookingsSummaryResponse {
  currency: string;
  dateFrom: string;
  dateTo: string;
  dateField: RevenueDateField;
  totals: {
    totalBookings: number;
    totalRevenue: number;
    avgOrderValue: number;
    medianOrderValue: number;
  };
  rates: { cancellationRate: number; completionRate: number };
  timing: { avgLeadTimeDays: number | null; avgDurationDays: number | null };
  byStatus: Array<{
    statusId: string | null;
    statusName: string;
    count: number;
    percentage: number;
  }>;
}

export interface UtilizationReportParams {
  dateFrom?: string;
  dateTo?: string;
  groupBy?: 'overall' | 'itemGroup' | 'category';
  sort?: 'highest' | 'lowest';
  /** Breakdown entries per page, 1-100. */
  limit?: number;
  /** Breakdown entries to skip: nextOffset of the previous page. */
  offset?: number;
}

export interface UtilizationReportResponse {
  dateFrom: string;
  dateTo: string;
  groupBy: 'overall' | 'itemGroup' | 'category';
  sort: 'highest' | 'lowest';
  overall: {
    activeItemCount: number;
    totalAvailableDays: number;
    totalRentedDays: number;
    utilizationRate: number;
  };
  breakdown?: Array<{
    key: string;
    label: string;
    availableDays: number;
    rentedDays: number;
    utilizationRate: number;
    itemCount: number;
  }>;
  /** With breakdown: how many groups or categories there are in all. */
  breakdownTotal?: number;
  /** With breakdown: the offset of the next page, or null on the last one. */
  nextOffset?: number | null;
}

export interface TopItemsReportParams {
  dateFrom?: string;
  dateTo?: string;
  rankBy?: 'revenue' | 'bookings' | 'rentedDays' | 'unitsRented';
  limit?: number;
}

export interface TopItemsReportResponse {
  currency: string;
  dateFrom: string;
  dateTo: string;
  rankBy: NonNullable<TopItemsReportParams['rankBy']>;
  entries: Array<{
    itemGroupId: string;
    name: string;
    categoryId: string | null;
    categoryName: string | null;
    revenue: number;
    bookingCount: number;
    rentedDays: number;
    unitsRented: number;
  }>;
}

export interface TopClientsReportParams {
  dateFrom?: string;
  dateTo?: string;
  rankBy?: 'spend' | 'bookings';
  excludeCancelled?: boolean;
  limit?: number;
}

export interface TopClientsReportResponse {
  currency: string;
  dateFrom: string;
  dateTo: string;
  rankBy: NonNullable<TopClientsReportParams['rankBy']>;
  excludeCancelled: boolean;
  entries: Array<{
    clientId: number;
    name: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
    spend: number;
    bookingCount: number;
    avgOrderValue: number;
  }>;
}

export interface OutstandingReportParams {
  dateFrom?: string;
  dateTo?: string;
  minBalance?: number;
  limit?: number;
}

export interface OutstandingReportResponse {
  currency: string;
  dateFrom: string;
  dateTo: string;
  totals: {
    totalReservations: number;
    reservationsWithBalance: number;
    totalBilled: number;
    totalPaid: number;
    totalOwed: number;
  };
  topByBalance: Array<{
    reservationId: number;
    reservationOrgId: number | null;
    startDate: string;
    endDate: string;
    statusId: string | null;
    statusName: string | null;
    clientId: number | null;
    clientName: string | null;
    clientLastName: string | null;
    clientEmail: string | null;
    clientPhone: string | null;
    totalCost: number;
    paidAmount: number;
    balanceDue: number;
  }>;
}

export interface OverdueReportParams {
  limit?: number;
  minDaysOverdue?: number;
}

export interface OverdueReportResponse {
  currency: string;
  asOf: string;
  totals: {
    overdueCount: number;
    overdueValue: number;
    bySeverity: { critical: number; warning: number; info: number };
  };
  entries: Array<{
    reservationId: number;
    reservationOrgId: number | null;
    startDate: string;
    endDate: string;
    statusId: string | null;
    statusName: string | null;
    clientId: number | null;
    clientName: string | null;
    clientLastName: string | null;
    clientEmail: string | null;
    clientPhone: string | null;
    totalCost: number | null;
    daysOverdue: number;
    severity: 'info' | 'warning' | 'critical';
    /** Units a confirmed return checklist left with the client; empty until a return is confirmed. */
    stillOutUnits: Array<{ itemId: string; sku: string | null }>;
  }>;
}

export interface PipelineReportParams {
  horizonDays?: number;
  groupBy?: 'day' | 'week' | 'month';
}

export interface PipelineReportResponse {
  currency: string;
  asOf: string;
  horizonDays: number;
  dateFrom: string;
  dateTo: string;
  groupBy: NonNullable<PipelineReportParams['groupBy']>;
  totals: { upcomingBookings: number; pipelineRevenue: number };
  byBucket: Array<{ key: string; label: string; bookingCount: number; revenue: number }>;
}

export type ProfitRankBy = 'revenue' | 'profit' | 'rentals' | 'utilization';

export type ProfitEntryType = 'item' | 'service' | 'subrental';

export interface ProfitReportParams {
  /** `YYYY-MM-DD` in the organization's timezone, included. Defaults to 29 days before `dateTo`. */
  dateFrom?: string;
  /** `YYYY-MM-DD` in the organization's timezone, included. Defaults to today there. */
  dateTo?: string;
  /** Defaults to `revenue`. */
  rankBy?: ProfitRankBy;
  /** 1-100. Defaults to 10. */
  limit?: number;
  /** Only rows of this type, ranked among themselves: `service` lists add-on services only. */
  type?: ProfitEntryType;
  /** Only this product's rows (its own units and its subrentals), whatever their rank. */
  itemGroupId?: string;
  /** Only this service's row, whatever its rank. */
  serviceId?: string;
}

/** One product, service or subrental of the profit report, as the Analytics page shows it. */
export interface PublicV1ProfitEntry {
  type: ProfitEntryType;
  /** Item group id, service id, or for a subrental its product's item group id. */
  id: string;
  /** Set for products and subrentals of a catalog product. */
  itemGroupId: string | null;
  /** Null for a subrental without a product or name. */
  name: string | null;
  categoryName: string | null;
  /** Units booked; times booked for a service. */
  rentals: number;
  /** Percent of the product's unit-days rented; products only. */
  utilization: number | null;
  revenue: number;
  /** Products: maintenance expenses of their units. Services: staff payouts. Subrentals: what the supplier charges. */
  expenses: number;
  profit: number;
}

export interface ProfitReportResponse {
  currency: string;
  dateFrom: string;
  dateTo: string;
  rankBy: ProfitRankBy;
  /** The `type` filter, when one was passed. */
  type?: ProfitEntryType;
  /** Rows that pass the type, itemGroupId and serviceId filters, before `limit`. */
  matched: number;
  /** The whole period, whatever the filters. */
  summary: {
    revenue: number;
    expenses: number;
    profit: number;
    /** The period of the same length right before this one. */
    previousPeriod: { dateFrom: string; dateTo: string; revenue: number; expenses: number; profit: number };
  };
  entries: PublicV1ProfitEntry[];
}

/** An RQL condition tree over bookings, as the MCP objects_query tool takes it. */
export type RqlWhere =
  | { all: RqlWhere[] }
  | { any: RqlWhere[] }
  | { field: string; op: string; value?: string | number | boolean | null | Array<string | number | boolean> };

export interface RevenueBreakdownReportParams {
  /** `YYYY-MM-DD` in the organization's timezone, included; bookings count in the period they end. Defaults to 29 days before `dateTo`. */
  dateFrom?: string;
  /** `YYYY-MM-DD` in the organization's timezone, included. Defaults to today there. */
  dateTo?: string;
  /** Only the bookings this picks, e.g. `{ field: 'services.name', op: 'contains', value: 'taxi' }`. */
  where?: RqlWhere;
  /** One booking key with one value per booking: `'startDate.isWeekend'`, `'status'`, `{ field: 'endDate', bucket: 'month' }`. */
  groupBy?: string | { field: string; bucket?: 'day' | 'week' | 'month' | 'year' };
  /** Only rows of this type. */
  type?: ProfitEntryType;
  /** Rows per group, 1-100. Defaults to 20. */
  limit?: number;
}

export interface RevenueBreakdownRow {
  type: ProfitEntryType;
  /** Item group id, service id, or for a subrental its product's item group id (`custom:<name>` without one). */
  id: string;
  itemGroupId: string | null;
  name: string | null;
  categoryName: string | null;
  /** Units booked; bookings it was on for a service. */
  rentals: number;
  /** Its share of the bookings' stored totals, as the Analytics page splits them. */
  revenue: number;
}

export interface RevenueBreakdownGroup {
  /** The key's value; null for bookings without one, or every booking without `groupBy`. */
  key: string | number | boolean | null;
  bookings: number;
  /** Stored totals of the group's bookings. */
  revenue: number;
  /** Revenue of the group's rows of the requested type, before `limit`. */
  rowsRevenue: number;
  /** Units booked (bookings, for services) over those rows, before `limit`. */
  rowsRentals: number;
  /** Rows of the requested type, before `limit`. */
  matched: number;
  entries: RevenueBreakdownRow[];
}

export interface RevenueBreakdownReportResponse {
  currency: string;
  dateFrom: string;
  dateTo: string;
  /** The key's name (`startDate.isWeekend`, `endDate:month`), or null. */
  groupBy: string | null;
  type?: ProfitEntryType;
  totals: { bookings: number; revenue: number; rowsRevenue: number };
  groups: RevenueBreakdownGroup[];
}

export interface ItemPerformanceReportParams {
  /** The product (item group) id. */
  itemGroupId: string;
  /** `YYYY-MM-DD` in the organization's timezone, included. Defaults to 29 days before `dateTo`. */
  dateFrom?: string;
  /** `YYYY-MM-DD` in the organization's timezone, included. Defaults to today there. */
  dateTo?: string;
}

export interface ItemPerformanceSummary {
  /** This product's share of booking revenue, split as the Analytics items table splits it. */
  revenue: number;
  previousRevenue: number;
  /** Percent change against the previous period, rounded; 100 when growing from nothing. */
  revenueChange: number;
  /** Maintenance expenses of the product's units in the period. */
  expenses: number;
  previousExpenses: number;
  profit: number;
  previousProfit: number;
  profitChange: number;
  /** Units booked in bookings ending in the period. */
  rentals: number;
  previousRentals: number;
  /** Bookings ending in the period that include the product. */
  bookings: number;
  previousBookings: number;
  utilization: number;
  previousUtilization: number;
  rentedUnitDays: number;
  totalUnitDays: number;
  /** Average length of those bookings in days; null without bookings. */
  averageRentalDays: number | null;
  /** Revenue per unit booked; null without rentals. */
  revenuePerRental: number | null;
  /** Revenue per rentable unit; null without units. */
  revenuePerUnit: number | null;
  /** Position by revenue among products that earned in the period, 1 = best; null when the product earned nothing. */
  revenueRank: number | null;
  rankedItems: number;
  /** Percent of the period's booking revenue. */
  revenueShare: number;
  clients: number;
  repeatClients: number;
}

/** Performance of one product in a period, computed as the Analytics page item view. */
export interface ItemPerformanceReportResponse {
  currency: string;
  dateFrom: string;
  dateTo: string;
  previousPeriod: { dateFrom: string; dateTo: string };
  item: {
    id: string;
    name: string;
    sku: string;
    categoryName: string | null;
    unitCount: number;
    price: number | null;
    priceType: string | null;
    isArchived: boolean;
    imageUrl: string | null;
  };
  summary: ItemPerformanceSummary;
  /** Length of each `series` point. */
  bucket: 'day' | 'week' | 'month';
  /** Per bucket: revenue and units of bookings ending in it, utilization of the time inside it. */
  series: Array<{ start: string; revenue: number; rentals: number; utilization: number }>;
  /** The product's units, busiest first, with the days they were booked and the maintenance spent on them. */
  units: Array<{
    id: string;
    sku: string;
    serialNumber: string | null;
    status: string;
    bookedDays: number;
    utilization: number;
    bookings: number;
    expenses: number;
  }>;
  /** `avatarUrl` is always null through the public API. */
  topClients: Array<{ id: number; name: string; bookings: number; revenue: number; avatarUrl: string | null }>;
  /** Other products most often in the same bookings; `share` is the percent of this product's bookings that had them. */
  bookedWith: Array<{ id: string; name: string; bookings: number; share: number; imageUrl: string | null }>;
  /** Bookings with the product overlapping the period, latest start first. */
  bookings: Array<{
    reservationId: number;
    reservationOrgId: number | null;
    clientName: string | null;
    start: string;
    end: string;
    quantity: number;
    /** Null for bookings ending outside the period. */
    revenue: number | null;
    /** Status name. */
    status: string | null;
  }>;
  /** Bookings with the product starting after now. */
  upcoming: { bookings: number; units: number; nextStart: string | null };
}
