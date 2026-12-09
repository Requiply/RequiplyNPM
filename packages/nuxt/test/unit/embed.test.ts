import { describe, it, expect } from 'vitest'
import { cartSnapshot, embedScriptAttributes, embedScriptUrl, themeCss, type EmbedRuntime } from '../../src/runtime/app/embed'
import { callAttr, dataAttributes } from '../../src/runtime/app/placeholder'

const config = { org: 'demo', publishableKey: '', apiUrl: 'https://api.requiply.com/', portalUrl: 'https://portal.requiply.com/', embed: {} }

describe('embedScriptUrl', () => {
  it('serves the runtime from the portal unless a script URL is given', () => {
    expect(embedScriptUrl(config, {})).toBe('https://portal.requiply.com/embed/v1/requiply-embed.js')
    expect(embedScriptUrl(config, { scriptUrl: 'https://cdn.example.com/rq.js' })).toBe('https://cdn.example.com/rq.js')
  })
})

describe('embedScriptAttributes', () => {
  it('writes only the options that were set, as the runtime reads them', () => {
    expect(embedScriptAttributes(config, {})).toEqual({
      'data-org': 'demo',
      'data-portal': 'https://portal.requiply.com',
      'data-api': 'https://api.requiply.com',
      'data-cart-icon': 'calendar',
      'data-button-icon': 'plus',
    })
    expect(embedScriptAttributes(config, { cartIcon: 'cart', buttonIcon: 'none' })).toMatchObject({
      'data-cart-icon': 'cart',
      'data-button-icon': 'none',
    })
    expect(embedScriptAttributes(config, {
      locale: 'uk',
      corners: 'rounded',
      floatingCart: false,
      cartPosition: 'left',
      startFrom: 'dates',
      callFloating: 'mobile',
      callHours: false,
      phones: ['+380441234567'],
      iconStyle: 'filled',
      location: 'kyiv',
    })).toMatchObject({
      'data-locale': 'uk',
      'data-corners': 'rounded',
      'data-cart': 'false',
      'data-cart-position': 'left',
      'data-start-from': 'dates',
      'data-call-float': 'mobile',
      'data-call-hours': 'false',
      'data-phones': '["+380441234567"]',
      'data-icon-style': 'filled',
      'data-location': 'kyiv',
    })
  })
})

describe('dataAttributes', () => {
  it('kebab-cases names and drops empty values', () => {
    expect(dataAttributes({ item: 'tent', showSearch: 'true', limit: 0, kind: undefined, label: '' }))
      .toEqual({ 'data-item': 'tent', 'data-show-search': 'true', 'data-limit': '0' })
  })

  it('maps the call option', () => {
    expect([callAttr(undefined), callAttr(false), callAttr(true), callAttr('label')]).toEqual([undefined, 'off', 'icon', 'label'])
  })
})

describe('cartSnapshot', () => {
  it('copies the runtime cart into plain data with sale lines named as the API names them', () => {
    const runtime = {
      cart: {
        items: [{ groupId: 'g1', quantity: 2 }],
        bundles: [{ bundleId: 'b1', quantity: 1, choices: ['o1'] }],
        saleLines: [{ groupId: 's1', quantity: 3 }],
        startDate: '2026-12-01T10:00:00',
        endDate: '2026-12-03T10:00:00',
      },
      count: 6,
      selectedServiceIds: ['svc'],
    } as unknown as EmbedRuntime
    const snapshot = cartSnapshot(runtime)
    expect(snapshot).toEqual({
      items: [{ groupId: 'g1', quantity: 2 }],
      bundles: [{ bundleId: 'b1', quantity: 1, choices: ['o1'] }],
      saleLines: [{ saleItemId: 's1', quantity: 3 }],
      serviceIds: ['svc'],
      startDate: '2026-12-01T10:00:00',
      endDate: '2026-12-03T10:00:00',
      count: 6,
    })
    expect(snapshot.items[0]).not.toBe(runtime.cart.items[0])
  })
})

describe('themeCss', () => {
  it('writes tokens as --rq- variables on :root, kebab-cased, empty ones left out', () => {
    expect(themeCss({ primary: '#0a7c59', radiusControl: '0px', onPrimary: '', font: '"DM Sans", sans-serif' }))
      .toBe(':root { --rq-primary: #0a7c59; --rq-radius-control: 0px; --rq-font: "DM Sans", sans-serif; }')
    expect(themeCss({})).toBeNull()
    expect(themeCss(undefined)).toBeNull()
  })

  it('drops characters that could end the rule', () => {
    expect(themeCss({ surface: 'red; } body { display: none' })).toBe(':root { --rq-surface: red  body  display: none; }')
  })
})

describe('embedScriptAttributes customization', () => {
  it('passes messages as JSON and the css as text', () => {
    expect(embedScriptAttributes(config, { messages: { add: 'Rent' }, css: ' .rq-btn { color: red } ' })).toMatchObject({
      'data-messages': '{"add":"Rent"}',
      'data-css': '.rq-btn { color: red }',
    })
    expect(embedScriptAttributes(config, { messages: {}, css: '  ' })).not.toHaveProperty('data-messages')
  })
})
