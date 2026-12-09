/** A phone number the call buttons offer, with an optional caption such as a department. */
export interface RequiplyPhone {
  number: string
  label?: string
}

/** The icon on the cart and booking buttons. `plus` only suits booking buttons. */
export type RequiplyButtonIcon = 'cart' | 'calendar' | 'truck' | 'plus' | 'none'

/**
 * Design tokens of the booking widgets, written to `:root` as `--rq-*` CSS variables
 * (`surface` becomes `--rq-surface`). Any CSS value works; leave a token out to keep the
 * default. Setting them in your own CSS works just as well.
 */
export interface RequiplyTheme {
  /** Buttons, links, the selected state. A hex color also derives `onPrimary`, `link` and the shade ramp. */
  primary?: string
  /** Text on `primary`. */
  onPrimary?: string
  /** Links and outlined buttons. */
  link?: string
  /** Font family; defaults to the page's body font. */
  font?: string
  /** Base font size, e.g. `15px`. */
  fontSize?: string
  /** Text color. */
  text?: string
  /** Card, drawer, dialog and field backgrounds. */
  surface?: string
  /** Image placeholders and quiet panels. */
  mutedBg?: string
  /** Card and divider borders. */
  border?: string
  /** Field and quantity stepper borders. */
  inputBorder?: string
  /** Height of buttons, fields and steppers, e.g. `48px`. */
  controlHeight?: string
  radiusCard?: string
  radiusControl?: string
  radiusPill?: string
  radiusImage?: string
  /** "Available", savings. */
  success?: string
  successBg?: string
  /** "Not available", errors. */
  danger?: string
  /** Chosen days and times in the date picker. */
  range?: string
  rangeSoft?: string
  onRange?: string
  /** Backdrop behind the cart and dialogs. */
  overlay?: string
  /** Any other `--rq-*` variable, by its name without the prefix. */
  [token: string]: string | undefined
}

/**
 * Texts of the widgets to replace, by key: `{ add: 'Rent' }` for every language, or per
 * language code: `{ uk: { add: 'Орендувати' } }`. Keys are the widget string keys, e.g.
 * `add`, `inCart`, `chooseDates`, `checkAvailability`, `availableCount` (`{n} available`).
 */
export type RequiplyMessages = Record<string, string | Record<string, string>>

/**
 * How the Requiply booking widgets look and behave. Every option is optional: the widgets
 * take the organization's color, corner style, language and currency from Requiply.
 */
export interface RequiplyEmbedOptions {
  /** Language of the widgets, e.g. `en` or `uk`. Defaults to the page's `<html lang>`, then the organization's language. */
  locale?: string
  /** Brand color as a hex value; defaults to the booking page color set in Requiply. */
  color?: string
  /** Corner style of buttons and cards; defaults to the booking page setting. */
  corners?: 'sharp' | 'soft' | 'rounded'
  /** Shows the floating cart button in a page corner. Off automatically on pages with a `<RequiplyCartButton>`. Default `true`. */
  floatingCart?: boolean
  /** Page corner of the floating cart. Default `right`. */
  cartPosition?: 'right' | 'left'
  /** Prices with a currency symbol (`₴ 500`) or code (`UAH 500`). Default `symbol`. */
  currencyDisplay?: 'symbol' | 'code'
  /** Whether visitors pick products or dates first; defaults to the organization's booking setting. */
  startFrom?: 'items' | 'dates'
  /**
   * Pickup location the widgets start at, for a business with several pickup locations: its
   * id, name or city (`kyiv`), or `any` (the default, every location). Visitors can still pick
   * another one next to the dates; sites with a page per location set it per page. Ignored
   * for a business with one location.
   */
  location?: string
  /** Where the portal's confirmation page sends visitors back to. Defaults to the page they booked from. */
  returnUrl?: string
  /** The website home the portal header logo leads back to. Defaults to the site origin. */
  siteUrl?: string
  /** Numbers for the call buttons; the organization's phone when empty. */
  phones?: Array<string | RequiplyPhone>
  /** Call button next to "Add to booking": hidden, an icon, or icon and "Call". Default `off`. */
  callButton?: 'off' | 'icon' | 'label'
  /** Floating call button: nowhere, on phones and tablets, or on every screen. Default `off`. */
  callFloating?: 'off' | 'mobile' | 'all'
  /** Text in the call window, such as a note that calls are recorded. */
  callNote?: string
  /** Whether the call window lists working hours. Default `true`. */
  callHours?: boolean
  /** Icon of the floating cart and `<RequiplyCartButton>`. Default `calendar`. */
  cartIcon?: RequiplyButtonIcon
  /** Icon of "Add to booking" on buttons and cards. Default `plus`. */
  buttonIcon?: RequiplyButtonIcon
  /** Line or solid icons. Default `outline`. */
  iconStyle?: 'outline' | 'filled'
  /** Design tokens, see {@link RequiplyTheme}. */
  theme?: RequiplyTheme
  /** Replacement texts, see {@link RequiplyMessages}. */
  messages?: RequiplyMessages
  /**
   * CSS added inside every widget after its own styles, the cart and dialogs included.
   * Elements carry `rq-` classes (`.rq-btn`, `.rq-card__name`, `.rq-drawer`); for styling
   * from your own stylesheet use their parts instead: `.requiply-button::part(btn)`.
   */
  css?: string
  /** Loads the widget runtime from another address, e.g. a self-hosted copy. Defaults to `<portalUrl>/embed/v1/requiply-embed.js`. */
  scriptUrl?: string
}

/** Options of the `requiply` key in `nuxt.config`. */
export interface ModuleOptions {
  /**
   * The organization code: the end of your booking page address, e.g. `my-rental` for
   * `portal.requiply.com/my-rental`. Needed by the booking widgets.
   * Env: `NUXT_PUBLIC_REQUIPLY_ORG`.
   */
  org?: string
  /**
   * Publishable API key (`rq_pk_...`) for `useRequiply()` in the browser and during SSR.
   * Safe to expose. Env: `NUXT_PUBLIC_REQUIPLY_PUBLISHABLE_KEY`.
   */
  publishableKey?: string
  /**
   * Secret API key (`rq_sk_...`) for `useRequiplyServer()` in server routes. Kept in the
   * private runtime config and never sent to the browser. Prefer the env variable
   * `NUXT_REQUIPLY_SECRET_KEY` over writing it into `nuxt.config`.
   */
  secretKey?: string
  /** Requiply API address. Default `https://api.requiply.com`. Env: `NUXT_PUBLIC_REQUIPLY_API_URL`. */
  apiUrl?: string
  /** Booking portal address. Default `https://portal.requiply.com`. Env: `NUXT_PUBLIC_REQUIPLY_PORTAL_URL`. */
  portalUrl?: string
  /**
   * Loads the booking widgets (buttons, product cards, cart, date picker) on every page.
   * `false` turns them off, e.g. for a site that only uses the API. On by default once `org` is set.
   */
  embed?: boolean | RequiplyEmbedOptions
  /** Registers the `<Requiply*>` components. Default `true`. */
  components?: boolean
}

/** What the module puts into `runtimeConfig.public.requiply`. */
export interface RequiplyPublicRuntimeConfig {
  org: string
  publishableKey: string
  apiUrl: string
  portalUrl: string
  embed: false | RequiplyEmbedOptions
}

/** What the module puts into the private `runtimeConfig.requiply`. */
export interface RequiplyPrivateRuntimeConfig {
  secretKey: string
}

/** A product as the booking portal's catalog describes it. */
export interface RequiplyProduct {
  id: string
  name: string
  sku: string
  /** The name the product goes by on websites. */
  slug: string | null
  /** `rental` for equipment booked for a period, `sale` for products the customer buys. */
  kind: 'rental' | 'sale'
  /** Base price per `priceType` unit (flat for products for sale). */
  price: number
  priceType: 'day' | 'hour' | 'month' | 'quote'
  depositAmount: number | null
  description: string | null
  categoryId: string | null
  categoryName: string | null
  imageUrl: string | null
  images: string[]
  /** Units the business can supply. */
  totalQuantity: number
  /** Units free for the chosen dates; null before dates are chosen. */
  availableQuantity: number | null
  /** A partner product with no cap: any quantity can be booked; do not show the counts. */
  unlimited?: boolean
  /**
   * Businesses with several pickup locations only: units per pickup location id, free for the
   * chosen dates or held there before dates are chosen. `availableQuantity` is then the most a
   * single location has. Null for partner products.
   */
  byLocation?: Record<string, number> | null
  /** Discounts by rental length: from `fromUnit` units on, `amount` percent of the base price (90 is 10% off). */
  pricingTiers: Array<{ fromUnit: number, toUnit: number | null, amount: number }>
  /** Filterable product properties. */
  properties: Array<{ key: string, name: string, type: string, value: string | number | boolean | string[] }>
}

/** A rental product in the cart. */
export interface RequiplyCartLine {
  /** The product (item group) id. */
  groupId: string
  quantity: number
}

/** A kit in the cart with the parts chosen for its choice groups. */
export interface RequiplyCartBundle {
  bundleId: string
  quantity: number
  choices?: string[]
}

/** The visitor's cart as the booking widgets hold it. */
export interface RequiplyCart {
  items: RequiplyCartLine[]
  bundles: RequiplyCartBundle[]
  /** Products for sale, which need no dates. */
  saleLines: Array<{ saleItemId: string, quantity: number }>
  /** Add-on services the visitor selected. */
  serviceIds: string[]
  /** Rental start, ISO date-time in the organization's time zone, or null before dates are chosen. */
  startDate: string | null
  endDate: string | null
  /** Number of units in the cart. */
  count: number
}
