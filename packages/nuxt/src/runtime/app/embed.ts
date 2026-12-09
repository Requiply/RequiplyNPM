import type { RequiplyCart, RequiplyEmbedOptions, RequiplyProduct, RequiplyPublicRuntimeConfig, RequiplyTheme } from '../types'

/**
 * The parts of the widget runtime (`window.RequiplyEmbed.runtime`, served by the booking
 * portal) the module relies on. Kept narrow and checked before use, since the runtime is
 * loaded from the portal and may be newer than this module.
 */
export interface EmbedRuntime {
  cart: {
    items: Array<{ groupId: string, quantity: number }>
    bundles: Array<{ bundleId: string, quantity: number, choices?: string[] }>
    saleLines: Array<{ groupId: string, quantity: number }>
    startDate: string | null
    endDate: string | null
  }
  readonly count: number
  readonly selectedServiceIds: string[]
  readonly hasDates: boolean
  readonly ui: {
    openCart: (() => void) | null
    openDatePicker: (() => void) | null
    openCall: (() => void) | null
  }
  subscribe(listener: () => void): () => void
  item(slug: string): RequiplyProduct | null
  itemById(id: string): RequiplyProduct | null
  line(groupId: string): { groupId: string, quantity: number } | null
  maxQuantity(groupId: string): number | null
  availabilityKnown(item: RequiplyProduct): boolean
  price(amount: number): string
  loadBySlugs(slugs: string[]): Promise<void>
  readCatalog(params: { ids?: string[], includeSale?: boolean }): Promise<unknown[]>
  requestAdd(groupId: string, quantity?: number): void
  setQuantity(groupId: string, quantity: number): void
  remove(groupId: string): void
  clear(): void
  setDates(startDate: string | null, endDate: string | null): void
  openPortal(): Promise<void>
}

interface EmbedGlobal {
  runtime?: EmbedRuntime
  scan?: () => void
}

/** The widget runtime once it has booted, else null. */
export function embedRuntime(): EmbedRuntime | null {
  if (typeof window === 'undefined') return null
  return (window as unknown as { RequiplyEmbed?: EmbedGlobal }).RequiplyEmbed?.runtime ?? null
}

const pendingSlugs = new Set<string>()
let flushing: Promise<void> | null = null

/**
 * Loads products into the runtime by slug, batching every call made in the same tick into
 * one catalog request, as the runtime does for the placeholders of a page.
 */
export function loadSlugs(runtime: EmbedRuntime, slugs: string[]): Promise<void> {
  for (const slug of slugs) if (slug) pendingSlugs.add(slug)
  flushing ??= Promise.resolve().then(async () => {
    const batch = [...pendingSlugs]
    pendingSlugs.clear()
    flushing = null
    if (batch.length) await runtime.loadBySlugs(batch)
  })
  return flushing
}

/** Asks the widget runtime to mount placeholders added since its last look. */
export function rescanEmbed(): void {
  if (typeof window === 'undefined') return
  (window as unknown as { RequiplyEmbed?: EmbedGlobal }).RequiplyEmbed?.scan?.()
}

/** An empty cart, the state before the widgets boot and on the server. */
export function emptyCart(): RequiplyCart {
  return { items: [], bundles: [], saleLines: [], serviceIds: [], startDate: null, endDate: null, count: 0 }
}

/** A plain copy of the runtime's cart, safe to keep in Vue state. */
export function cartSnapshot(runtime: EmbedRuntime): RequiplyCart {
  const { cart } = runtime
  return {
    items: cart.items.map(line => ({ groupId: line.groupId, quantity: line.quantity })),
    bundles: cart.bundles.map(line => ({
      bundleId: line.bundleId,
      quantity: line.quantity,
      ...(line.choices ? { choices: [...line.choices] } : {}),
    })),
    saleLines: cart.saleLines.map(line => ({ saleItemId: line.groupId, quantity: line.quantity })),
    serviceIds: [...(runtime.selectedServiceIds ?? [])],
    startDate: cart.startDate,
    endDate: cart.endDate,
    count: runtime.count,
  }
}

/**
 * The theme as a `:root` rule of `--rq-*` variables, or null without tokens. Values are
 * written as given; characters that could end the rule are dropped.
 */
export function themeCss(theme: RequiplyTheme | undefined): string | null {
  const declarations = Object.entries(theme ?? {})
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim() !== '')
    .map(([token, value]) => `--rq-${token.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`).replace(/[^a-z0-9-]/g, '')}: ${value.replace(/[;{}<>]/g, '').trim()};`)
  return declarations.length ? `:root { ${declarations.join(' ')} }` : null
}

/** The script URL of the widget runtime. */
export function embedScriptUrl(config: Pick<RequiplyPublicRuntimeConfig, 'portalUrl'>, embed: RequiplyEmbedOptions): string {
  return embed.scriptUrl || `${config.portalUrl.replace(/\/+$/, '')}/embed/v1/requiply-embed.js`
}

/**
 * The `data-*` attributes the widget runtime reads from its script tag. Only options that
 * were set are written, so the organization's own settings apply to the rest.
 */
export function embedScriptAttributes(config: RequiplyPublicRuntimeConfig, embed: RequiplyEmbedOptions): Record<string, string> {
  const attrs: Record<string, string | undefined> = {
    'data-org': config.org,
    'data-portal': config.portalUrl.replace(/\/+$/, ''),
    'data-api': config.apiUrl.replace(/\/+$/, ''),
    'data-locale': embed.locale,
    'data-color': embed.color,
    'data-corners': embed.corners,
    'data-return-url': embed.returnUrl,
    'data-site-url': embed.siteUrl,
    'data-cart': embed.floatingCart === undefined ? undefined : String(embed.floatingCart),
    'data-cart-position': embed.cartPosition,
    'data-currency-display': embed.currencyDisplay,
    'data-start-from': embed.startFrom,
    'data-location': embed.location?.trim() || undefined,
    'data-phones': embed.phones?.length ? JSON.stringify(embed.phones) : undefined,
    'data-call': embed.callButton,
    'data-call-float': embed.callFloating,
    'data-call-note': embed.callNote,
    'data-call-hours': embed.callHours === undefined ? undefined : String(embed.callHours),
    // Nuxt sites get a calendar on the cart ("your booking" is a period) and a plus on
    // "Add to booking"; the widget runtime's own default is a cart on both.
    'data-cart-icon': embed.cartIcon ?? 'calendar',
    'data-button-icon': embed.buttonIcon ?? 'plus',
    'data-icon-style': embed.iconStyle,
    'data-messages': embed.messages && Object.keys(embed.messages).length ? JSON.stringify(embed.messages) : undefined,
    'data-css': embed.css?.trim() || undefined,
  }
  return Object.fromEntries(Object.entries(attrs).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''))
}
