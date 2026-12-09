// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { EmbedRuntime, RequiplyProduct as ProductData } from '@requiply/embed'
import {
  RequiplyBookButton, RequiplyCartButton, RequiplyDatePicker, RequiplyLocation, RequiplyPortalButton, RequiplyProduct,
  RequiplyProductList, RequiplyProvider, RequiplyScript, useRequiplyCart,
} from '../src/index'

const product = (over: Partial<ProductData> = {}): ProductData => ({
  id: '11111111-1111-4111-8111-111111111111', name: 'Festival tent', sku: 'T', slug: 'festival-tent', kind: 'rental',
  price: 90, priceType: 'day', depositAmount: null, description: null, categoryId: null, categoryName: null,
  imageUrl: null, images: [], totalQuantity: 3, availableQuantity: null, pricingTiers: [], properties: [], ...over,
})

const listeners: Array<() => void> = []
const runtime = {
  cart: { items: [{ groupId: '11111111-1111-4111-8111-111111111111', quantity: 2 }], bundles: [], saleLines: [], startDate: '2026-12-15T10:00:00', endDate: '2026-12-17T10:00:00' },
  count: 2, selectedServiceIds: [], hasDates: true,
  ui: { openCart: vi.fn(), openDatePicker: null, openCall: null },
  subscribe: (listener: () => void) => { listeners.push(listener); return () => undefined },
  item: (slug: string) => (slug === 'festival-tent' ? product() : null),
  itemById: (id: string) => (id === product().id ? product() : null),
  maxQuantity: () => 2,
  price: (amount: number) => `$${amount}.00`,
  loadBySlugs: vi.fn(async () => undefined),
  readCatalog: vi.fn(async () => []),
  requestAdd: vi.fn(), setQuantity: vi.fn(), remove: vi.fn(), clear: vi.fn(), setDates: vi.fn(), openPortal: vi.fn(async () => undefined),
} as unknown as EmbedRuntime

afterEach(() => vi.unstubAllGlobals())

describe('server rendering', () => {
  it('renders the placeholders with their options, the fallback inside, and the theme', () => {
    const html = renderToString(
      <RequiplyProvider org="demo-rental" embed={{ theme: { primary: '#016e88' } }}>
        <RequiplyBookButton item="festival-tent" call="label"><a href="https://portal.requiply.com/demo-rental">From $90 / day</a></RequiplyBookButton>
        <RequiplyProductList showSearch limit={6} kind="all" className="catalog" />
        <RequiplyDatePicker />
        <RequiplyLocation location="kyiv" />
        <RequiplyCartButton label="Booking" />
        <RequiplyPortalButton ghost />
      </RequiplyProvider>,
    )
    expect(html).toContain('<style data-requiply-theme="">:root { --rq-primary: #016e88; }</style>')
    expect(html).toContain('<div class="requiply-button" data-item="festival-tent" data-call="label"><a href="https://portal.requiply.com/demo-rental">From $90 / day</a></div>')
    expect(html).toContain('<div class="requiply-list catalog" data-limit="6" data-show-search="true" data-kind="all"></div>')
    expect(html).toContain('<div class="requiply-datepicker"></div>')
    expect(html).toContain('<div class="requiply-location" data-location="kyiv"></div>')
    expect(html).toContain('<span class="requiply-cart-button" data-label="Booking"></span>')
    expect(html).toContain('<span class="requiply-portal-button" data-style="ghost"></span>')
    expect(html).not.toContain('<script')
  })

  it('renders the script tag for a server-rendered head', () => {
    const html = renderToString(<RequiplyScript org="demo-rental" embed={{ floatingCart: false, location: 'kyiv' }} />)
    expect(html).toContain('data-location="kyiv"')
    expect(html).toContain('src="https://portal.requiply.com/embed/v1/requiply-embed.js"')
    expect(html).toMatch(/data-org="demo-rental".*data-api="https:\/\/api.requiply.com".*data-cart="false".*data-cart-icon="calendar".*data-button-icon="plus"/)
  })

  it('server-renders a headless product from initial data', () => {
    const html = renderToString(
      <RequiplyProvider org="demo-rental" embed={false}>
        <RequiplyProduct item="festival-tent" initial={product()}>
          {({ product: p, price, ready, inCart }) => <p>{p?.name} | {price ?? p?.price} | {String(ready)} | {inCart}</p>}
        </RequiplyProduct>
      </RequiplyProvider>,
    )
    expect(html.replace(/<!-- -->/g, '')).toContain('<p>Festival tent | 90 | false | 0</p>')
  })

  it('refuses a secret key in the publishable slot', () => {
    expect(() => renderToString(<RequiplyProvider org="demo" publishableKey="rq_sk_live_abc" />)).toThrow('secret key')
  })
})

describe('in the browser', () => {
  beforeAll(() => {
    ;(window as unknown as { RequiplyEmbed: unknown }).RequiplyEmbed = { runtime }
  })

  it('adds the widget script once, with its options', () => {
    render(<><RequiplyProvider org="demo-rental" embed={{ locale: 'en' }} /><RequiplyProvider org="demo-rental" /></>)
    const scripts = document.head.querySelectorAll('script[data-requiply-embed]')
    expect(scripts).toHaveLength(1)
    expect(scripts[0]!.getAttribute('src')).toBe('https://portal.requiply.com/embed/v1/requiply-embed.js')
    expect(scripts[0]!.getAttribute('data-locale')).toBe('en')
  })

  it('hydrates server HTML without mismatches while the widgets are already loaded', async () => {
    function Badge() {
      const { ready, count } = useRequiplyCart()
      return <button type="button" disabled={!ready}>Cart {count}</button>
    }
    const app = (
      <RequiplyProvider org="demo-rental" embed={false}>
        <Badge />
        <RequiplyBookButton item="festival-tent" />
      </RequiplyProvider>
    )
    const container = document.createElement('div')
    container.innerHTML = renderToString(app)
    expect(container.innerHTML).toContain('Cart <!-- -->0')
    // What the widget runtime does to a placeholder before React hydrates.
    container.querySelector('.requiply-button')!.setAttribute('data-rq-mounted', '1')
    document.body.appendChild(container)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await act(async () => {
      hydrateRoot(container, app)
    })
    expect(container.querySelector('button')!.textContent).toBe('Cart 2')
    expect(errors).not.toHaveBeenCalled()
    errors.mockRestore()
  })

  it('keeps the cart hook in sync with the widgets and passes actions through', async () => {
    let cart: ReturnType<typeof useRequiplyCart> | undefined
    function Probe() {
      cart = useRequiplyCart()
      return <span>{cart.count}</span>
    }
    render(<RequiplyProvider org="demo-rental" embed={false}><Probe /></RequiplyProvider>)
    await waitFor(() => expect(cart?.ready).toBe(true))
    ;(runtime as { count: number }).count = 5
    act(() => listeners.forEach(listener => listener()))
    expect(cart?.count).toBe(5)
    cart!.openCart()
    expect(runtime.ui.openCart).toHaveBeenCalled()
    expect(await cart!.addToCart('festival-tent', 2)).toBe(true)
    expect(runtime.requestAdd).toHaveBeenCalledWith(product().id, 2)
  })

  it('reads headless products from the catalog in one request, then shows live values', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ items: [product(), product({ id: '22222222-2222-4222-8222-222222222222', slug: 'stage', name: 'Stage' })] })))
    vi.stubGlobal('fetch', fetcher)
    render(
      <RequiplyProvider org="demo-rental" apiUrl="https://api.example.test" embed={false}>
        {['festival-tent', 'stage'].map(slug => (
          <RequiplyProduct key={slug} item={slug}>
            {({ product: p, price, available, inCart }) => <p data-testid={slug}>{p?.name ?? 'loading'} | {price ?? '-'} | {available ?? '-'} | {inCart}</p>}
          </RequiplyProduct>
        ))}
      </RequiplyProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('stage').textContent).toBe('Stage | $90.00 | - | 0'))
    expect(screen.getByTestId('festival-tent').textContent).toBe('Festival tent | $90.00 | 2 | 2')
    expect(fetcher).toHaveBeenCalledOnce()
    expect(String(fetcher.mock.calls[0]![0])).toContain('https://api.example.test/api/portal/v1/orgs/demo-rental/catalog?includeSale=1&slugs=festival-tent%2Cstage')
  })
})
