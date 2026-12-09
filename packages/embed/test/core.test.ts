// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  addToCart, cartSnapshot, createCatalogLoader, embedScriptAttributes, embedScriptUrl, fetchProducts,
  getEmbedSnapshot, getServerEmbedSnapshot, placeholderAttributes, productLiveState, subscribeEmbed, themeCss,
  type EmbedRuntime, type RequiplyProduct,
} from '../src/index'

const config = { org: 'demo', apiUrl: 'https://api.requiply.com/', portalUrl: 'https://portal.requiply.com/' }

const product = (over: Partial<RequiplyProduct> = {}): RequiplyProduct => ({
  id: '11111111-1111-4111-8111-111111111111', name: 'Tent', sku: 'T', slug: 'tent', kind: 'rental', price: 50,
  priceType: 'day', depositAmount: null, description: null, categoryId: null, categoryName: null, imageUrl: null,
  images: [], totalQuantity: 3, availableQuantity: null, pricingTiers: [], properties: [], ...over,
})

describe('script options', () => {
  it('serves the runtime from the portal and writes only options that were set, with the framework icon defaults', () => {
    expect(embedScriptUrl(config)).toBe('https://portal.requiply.com/embed/v1/requiply-embed.js')
    expect(embedScriptUrl(config, { scriptUrl: 'https://cdn.example.com/rq.js' })).toBe('https://cdn.example.com/rq.js')
    expect(embedScriptAttributes(config)).toEqual({
      'data-org': 'demo', 'data-portal': 'https://portal.requiply.com', 'data-api': 'https://api.requiply.com',
      'data-cart-icon': 'calendar', 'data-button-icon': 'plus',
    })
    expect(embedScriptAttributes({ org: 'demo' }, { floatingCart: false, messages: { add: 'Rent' }, css: ' .rq-btn{} ', cartIcon: 'cart' })).toMatchObject({
      'data-api': 'https://api.requiply.com', 'data-cart': 'false', 'data-messages': '{"add":"Rent"}', 'data-css': '.rq-btn{}', 'data-cart-icon': 'cart',
    })
  })

  it('passes the pickup location only when one is set', () => {
    expect(embedScriptAttributes({ org: 'demo' }, { location: 'kyiv' })['data-location']).toBe('kyiv')
    expect(embedScriptAttributes({ org: 'demo' }, { location: '  ' })).not.toHaveProperty('data-location')
    expect(embedScriptAttributes({ org: 'demo' })).not.toHaveProperty('data-location')
  })

  it('writes theme tokens as --rq- variables and drops characters that could end the rule', () => {
    expect(themeCss({ primary: '#016e88', radiusControl: '0px', onPrimary: '' })).toBe(':root { --rq-primary: #016e88; --rq-radius-control: 0px; }')
    expect(themeCss({ surface: 'red; } body { display: none' })).toBe(':root { --rq-surface: red  body  display: none; }')
    expect(themeCss(undefined)).toBeNull()
  })
})

describe('placeholderAttributes', () => {
  it('maps each component\'s props to the data attributes the runtime reads', () => {
    expect(placeholderAttributes('bookButton', { item: 'tent', call: true })).toEqual({ 'data-item': 'tent', 'data-call': 'icon' })
    expect(placeholderAttributes('productList', { category: 'c1', limit: 6, showSearch: true, kind: 'all' }))
      .toEqual({ 'data-category': 'c1', 'data-limit': '6', 'data-show-search': 'true', 'data-kind': 'all' })
    expect(placeholderAttributes('portalButton', { ghost: true })).toEqual({ 'data-style': 'ghost' })
    expect(placeholderAttributes('accountLinks', { hideRegister: true })).toEqual({ 'data-hide-register': 'true' })
    expect(placeholderAttributes('callButton', { iconOnly: true, label: 'Call' })).toEqual({ 'data-label': 'Call', 'data-style': 'icon' })
    expect(placeholderAttributes('datePicker', {})).toEqual({})
    expect(placeholderAttributes('location', {})).toEqual({})
    expect(placeholderAttributes('location', { location: 'kyiv', hidden: true })).toEqual({ 'data-location': 'kyiv', 'data-hidden': 'true' })
  })
})

describe('catalog', () => {
  it('reads slugs and ids in one request and finds each product', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ items: [product()] })))
    const loader = createCatalogLoader(config, fetcher as unknown as typeof fetch)
    const [bySlug, byId, missing] = await Promise.all([loader.load('tent'), loader.load('11111111-1111-4111-8111-111111111111'), loader.load('nope')])
    expect(fetcher).toHaveBeenCalledOnce()
    expect(String(fetcher.mock.calls[0]![0])).toBe('https://api.requiply.com/api/portal/v1/orgs/demo/catalog?includeSale=1&slugs=tent%2Cnope&ids=11111111-1111-4111-8111-111111111111')
    expect([bySlug?.name, byId?.name, missing]).toEqual(['Tent', 'Tent', null])
  })

  it('fails loudly on an error response', async () => {
    const fetcher = vi.fn(async () => new Response('no', { status: 500 }))
    await expect(fetchProducts(config, ['tent'], fetcher as unknown as typeof fetch)).rejects.toThrow('status 500')
  })
})

describe('the widget store', () => {
  let listeners: Array<() => void>
  let runtime: EmbedRuntime

  beforeEach(() => {
    listeners = []
    runtime = {
      cart: { items: [{ groupId: 'g1', quantity: 2 }], bundles: [], saleLines: [{ groupId: 's1', quantity: 1 }], startDate: '2026-12-01T10:00:00', endDate: '2026-12-03T10:00:00' },
      count: 3, selectedServiceIds: ['svc'], hasDates: true,
      ui: { openCart: null, openDatePicker: null, openCall: null },
      subscribe: (listener: () => void) => { listeners.push(listener); return () => undefined },
      item: (slug: string) => (slug === 'tent' ? product({ id: 'g1' }) : null),
      itemById: (id: string) => (id === 'g1' ? product({ id: 'g1' }) : null),
      maxQuantity: () => 1,
      price: (amount: number) => `$${amount}`,
      loadBySlugs: vi.fn(async () => undefined),
      readCatalog: vi.fn(async () => []),
      requestAdd: vi.fn(), setQuantity: vi.fn(), remove: vi.fn(), clear: vi.fn(), setDates: vi.fn(), openPortal: vi.fn(async () => undefined),
    } as unknown as EmbedRuntime
  })

  it('starts from the server snapshot, then publishes the runtime\'s cart once it boots and on every change', () => {
    expect(getEmbedSnapshot()).toBe(getServerEmbedSnapshot())
    const seen: number[] = []
    subscribeEmbed(() => seen.push(getEmbedSnapshot().version))
    ;(window as unknown as { RequiplyEmbed: unknown }).RequiplyEmbed = { runtime }
    document.dispatchEvent(new CustomEvent('requiply:ready'))
    expect(getEmbedSnapshot()).toMatchObject({ ready: true, cart: { count: 3, saleLines: [{ saleItemId: 's1', quantity: 1 }], serviceIds: ['svc'] } })
    const before = getEmbedSnapshot()
    listeners.forEach(listener => listener())
    expect(getEmbedSnapshot()).not.toBe(before)
    expect(seen).toEqual([1, 2])
    expect(getServerEmbedSnapshot()).toMatchObject({ ready: false, version: 0 })
  })

  it('computes a product\'s live state and adds by slug through the runtime', async () => {
    ;(window as unknown as { RequiplyEmbed: unknown }).RequiplyEmbed = { runtime }
    const state = productLiveState('tent', null, getEmbedSnapshot())
    expect(state).toMatchObject({ price: '$50', available: 1, hasDates: true, inCart: 2, soldOut: false })
    expect(await addToCart('tent', 2)).toBe(true)
    expect(runtime.requestAdd).toHaveBeenCalledWith('g1', 2)
    expect(await addToCart('unknown')).toBe(false)
    expect(cartSnapshot(runtime).items[0]).not.toBe(runtime.cart.items[0])
  })
})
