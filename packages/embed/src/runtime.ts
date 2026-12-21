import type { RequiplyCart, RequiplyProduct } from './types.js'

/**
 * The parts of the widget runtime (`window.RequiplyEmbed.runtime`, served by the booking
 * portal) the framework packages rely on. Kept narrow and checked before use, since the
 * runtime is loaded from the portal and may be newer than these packages.
 */
export interface EmbedRuntime {
  cart: {
    items: Array<{ groupId: string, quantity: number, variant?: string }>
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
  maxQuantity(groupId: string, variant?: string | null): number | null
  price(amount: number): string
  loadBySlugs(slugs: string[]): Promise<void>
  readCatalog(params: { ids?: string[], includeSale?: boolean }): Promise<unknown[]>
  requestAdd(groupId: string, quantity?: number, variant?: string | null): void
  setQuantity(groupId: string, quantity: number, variant?: string | null): void
  remove(groupId: string, variant?: string | null): void
  clear(): void
  setDates(startDate: string | null, endDate: string | null): void
  openPortal(): Promise<void>
}

interface EmbedGlobal {
  runtime?: EmbedRuntime
  scan?: () => void
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Whether a product reference is an id rather than a slug. */
export function isProductId(item: string): boolean {
  return UUID.test(item)
}

function embedGlobal(): EmbedGlobal | undefined {
  if (typeof window === 'undefined') return undefined
  return (window as unknown as { RequiplyEmbed?: EmbedGlobal }).RequiplyEmbed
}

/** The widget runtime once it has booted, else null (always null on the server). */
export function embedRuntime(): EmbedRuntime | null {
  return embedGlobal()?.runtime ?? null
}

/** Asks the widget runtime to mount placeholders added since its last look. */
export function rescanEmbed(): void {
  embedGlobal()?.scan?.()
}

/** Resolves with the widget runtime once it has booted. Never resolves on the server. */
export function whenEmbedReady(): Promise<EmbedRuntime> {
  return new Promise((resolve) => {
    const runtime = embedRuntime()
    if (runtime) return resolve(runtime)
    if (typeof document === 'undefined') return
    document.addEventListener('requiply:ready', () => {
      const booted = embedRuntime()
      if (booted) resolve(booted)
    }, { once: true })
  })
}

/** An empty cart, the state before the widgets boot and on the server. */
export function emptyCart(): RequiplyCart {
  return { items: [], bundles: [], saleLines: [], serviceIds: [], startDate: null, endDate: null, count: 0 }
}

/** A plain copy of the runtime's cart, safe to keep in framework state. */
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

/** What the widgets' state looks like to a framework: whether they loaded, the cart, and a change counter. */
export interface EmbedSnapshot {
  ready: boolean
  cart: RequiplyCart
  /** Grows on every runtime change (cart, dates, products loaded); read it to recompute runtime-derived values. */
  version: number
}

const SERVER_SNAPSHOT: EmbedSnapshot = Object.freeze({ ready: false, cart: Object.freeze(emptyCart()) as RequiplyCart, version: 0 })
let snapshot: EmbedSnapshot = SERVER_SNAPSHOT
const listeners = new Set<() => void>()
let watching = false

function publish(runtime: EmbedRuntime): void {
  snapshot = { ready: true, cart: cartSnapshot(runtime), version: snapshot.version + 1 }
  for (const listener of listeners) listener()
}

function watchRuntime(): void {
  if (watching || typeof window === 'undefined') return
  watching = true
  const attach = (runtime: EmbedRuntime) => {
    runtime.subscribe(() => publish(runtime))
    publish(runtime)
  }
  const booted = embedRuntime()
  if (booted) return attach(booted)
  document.addEventListener('requiply:ready', () => {
    const runtime = embedRuntime()
    if (runtime) attach(runtime)
  }, { once: true })
}

/**
 * Subscribes to the widgets' state, the shape React's `useSyncExternalStore` expects. The
 * first subscriber starts watching the runtime; until it boots the snapshot is the server one.
 */
export function subscribeEmbed(listener: () => void): () => void {
  listeners.add(listener)
  watchRuntime()
  return () => {
    listeners.delete(listener)
  }
}

/** The current widget state; the same object until something changes. */
export function getEmbedSnapshot(): EmbedSnapshot {
  return snapshot
}

/** The state the server renders and hydration starts from: not ready, empty cart. */
export function getServerEmbedSnapshot(): EmbedSnapshot {
  return SERVER_SNAPSHOT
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

/**
 * Adds a product by slug or id like "Add to booking": asks for dates first when the
 * organization starts bookings from dates, then opens the cart.
 * @param variant For a product with variants, the picked value (boot size "44").
 * @returns False when the widgets have not loaded or the product is unknown or hidden.
 */
export async function addToCart(item: string, quantity = 1, variant?: string | null): Promise<boolean> {
  const runtime = embedRuntime()
  if (!runtime || !item) return false
  let product = runtime.itemById(item) ?? runtime.item(item)
  if (!product && !isProductId(item)) {
    await runtime.loadBySlugs([item])
    product = runtime.item(item)
  }
  if (!product && isProductId(item)) {
    await runtime.readCatalog({ ids: [item], includeSale: true })
    product = runtime.itemById(item)
  }
  if (!product) return false
  if (variant) runtime.requestAdd(product.id, quantity, variant)
  else runtime.requestAdd(product.id, quantity)
  return true
}

/** The live values of a product once the widgets loaded, for headless product UIs. */
export interface ProductLiveState {
  /** The widgets' copy of the product, with availability for the chosen dates; null until loaded. */
  live: RequiplyProduct | null
  /** Base price formatted in the organization's currency and the widget language. */
  price: string | null
  /** Units that can still be booked; null when unknown or unlimited. */
  available: number | null
  hasDates: boolean
  /** True when the dates are chosen (or it is for sale) and none is free. */
  soldOut: boolean
  /** Units of the product in the cart. */
  inCart: number
}

/** Computes a product's live state from the runtime and a cart snapshot. */
export function productLiveState(item: string, fallback: RequiplyProduct | null, state: EmbedSnapshot): ProductLiveState {
  const runtime = state.ready ? embedRuntime() : null
  const live = runtime && item ? (isProductId(item) ? runtime.itemById(item) : runtime.item(item)) : null
  const product = live ?? fallback
  const hasDates = Boolean(state.cart.startDate && state.cart.endDate)
  const available = live && runtime ? runtime.maxQuantity(live.id) : null
  const id = product?.id
  const rented = id ? state.cart.items.filter(line => line.groupId === id).reduce((sum, line) => sum + line.quantity, 0) : 0
  const inCart = id
    ? rented || (state.cart.saleLines.find(line => line.saleItemId === id)?.quantity ?? 0)
    : 0
  return {
    live,
    price: runtime && product ? runtime.price(product.price) : null,
    available,
    hasDates,
    soldOut: (product?.kind === 'sale' || hasDates) && available === 0,
    inCart,
  }
}
