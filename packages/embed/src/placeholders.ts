/**
 * The booking widget placeholders: an element with the widget's class and `data-*` options
 * that the widget runtime fills in a shadow root. Framework packages render these.
 */
export const PLACEHOLDERS = {
  bookButton: { className: 'requiply-button', tag: 'div' },
  productCard: { className: 'requiply-card', tag: 'div' },
  productList: { className: 'requiply-list', tag: 'div' },
  priceTiers: { className: 'requiply-tiers', tag: 'div' },
  bundle: { className: 'requiply-bundle', tag: 'div' },
  datePicker: { className: 'requiply-datepicker', tag: 'div' },
  cartButton: { className: 'requiply-cart-button', tag: 'span' },
  portalButton: { className: 'requiply-portal-button', tag: 'span' },
  accountLinks: { className: 'requiply-account-links', tag: 'span' },
  callButton: { className: 'requiply-call-button', tag: 'span' },
  location: { className: 'requiply-location', tag: 'div' },
} as const

export type PlaceholderKind = keyof typeof PLACEHOLDERS

type Attrs = Record<string, string | number | boolean | null | undefined>

/** `{ showSearch: 'true' }` → `{ 'data-show-search': 'true' }`, leaving out empty values. */
export function dataAttributes(attrs: Attrs): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === '') continue
    out[`data-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`] = String(value)
  }
  return out
}

/** Boolean-ish call option → the placeholder's `data-call` value. */
export function callAttr(call: boolean | 'off' | 'icon' | 'label' | undefined): string | undefined {
  if (call === undefined) return undefined
  if (call === false) return 'off'
  if (call === true) return 'icon'
  return call
}

/** Props of each placeholder, as the framework components take them. */
export interface PlaceholderProps {
  bookButton: { item: string, call?: boolean | 'off' | 'icon' | 'label' }
  productCard: { item: string }
  productList: { category?: string, limit?: number, search?: string, showSearch?: boolean, kind?: 'rental' | 'sale' | 'all' }
  priceTiers: { item: string }
  bundle: { bundle: string }
  datePicker: Record<string, never>
  cartButton: { label?: string }
  portalButton: { label?: string, ghost?: boolean }
  accountLinks: { loginLabel?: string, registerLabel?: string, hideRegister?: boolean, showName?: boolean }
  callButton: { label?: string, iconOnly?: boolean }
  /** `location` picks that pickup location on this page (id, name, city or `any`); `hidden` picks it without showing the choice. */
  location: { location?: string, hidden?: boolean }
}

/** The `data-*` attributes of a placeholder for its props. */
export function placeholderAttributes<K extends PlaceholderKind>(kind: K, props: PlaceholderProps[K]): Record<string, string> {
  const p = props as Record<string, unknown>
  const flag = (value: unknown) => (value ? 'true' : undefined)
  switch (kind) {
    case 'bookButton': return dataAttributes({ item: p.item as string, call: callAttr(p.call as never) })
    case 'productCard':
    case 'priceTiers': return dataAttributes({ item: p.item as string })
    case 'productList': return dataAttributes({ category: p.category as string, limit: p.limit as number, search: p.search as string, showSearch: flag(p.showSearch), kind: p.kind as string })
    case 'bundle': return dataAttributes({ bundle: p.bundle as string })
    case 'cartButton': return dataAttributes({ label: p.label as string })
    case 'portalButton': return dataAttributes({ label: p.label as string, style: p.ghost ? 'ghost' : undefined })
    case 'accountLinks': return dataAttributes({ loginLabel: p.loginLabel as string, registerLabel: p.registerLabel as string, hideRegister: flag(p.hideRegister), showName: flag(p.showName) })
    case 'callButton': return dataAttributes({ label: p.label as string, style: p.iconOnly ? 'icon' : undefined })
    case 'location': return dataAttributes({ location: p.location as string, hidden: flag(p.hidden) })
    default: return {}
  }
}
