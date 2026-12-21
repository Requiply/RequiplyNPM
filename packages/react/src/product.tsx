'use client'

import { addToCart, embedRuntime, isProductId, loadSlugs, productLiveState, type RequiplyProduct } from '@requiply/embed'
import { useEffect, useState, type ReactNode } from 'react'
import { useEmbedSnapshot } from './hooks.js'
import { useRequiplyContext } from './provider.js'

export interface UseRequiplyProductOptions {
  /**
   * The product as already read on the server (`fetchProducts()` in a Server Component or a
   * loader), so it renders in the server HTML and is not fetched again in the browser.
   */
  initial?: RequiplyProduct | null
}

export interface UseRequiplyProduct {
  /** The product: `initial`, else read from the public catalog, then the widgets' live copy. Null if unknown or hidden. */
  product: RequiplyProduct | null
  /** True while the product is being read in the browser. */
  pending: boolean
  /** True once the widgets loaded; the values below are live only from then on. */
  ready: boolean
  /** The base price formatted in the organization's currency and the widget language; null before `ready`. */
  price: string | null
  hasDates: boolean
  /** Units that can still be booked for the dates (stock for products for sale); null when unknown or unlimited. */
  available: number | null
  /** True when the dates are chosen and none is free. */
  soldOut: boolean
  /** Units of this product in the cart. */
  inCart: number
  /**
   * Adds like "Add to booking": asks for dates first when bookings start from dates, then opens
   * the cart. For a product with variants pass the picked value (`product.variantField`).
   */
  add: (quantity?: number, variant?: string | null) => Promise<boolean>
  /** Sets the quantity in the cart (of one variant value when given); 0 removes it. */
  setQuantity: (quantity: number, variant?: string | null) => void
  remove: (variant?: string | null) => void
}

/**
 * Everything to build your own product card or page while the widgets keep handling dates,
 * the cart and checkout. `item` is the product slug or id. All products of a page are read
 * in one catalog request.
 */
export function useRequiplyProduct(item: string, options: UseRequiplyProductOptions = {}): UseRequiplyProduct {
  const { catalog } = useRequiplyContext()
  const state = useEmbedSnapshot()
  const initialMatches = Boolean(options.initial && (options.initial.slug === item || options.initial.id === item))
  const [fetched, setFetched] = useState<{ item: string, product: RequiplyProduct | null } | null>(
    initialMatches ? { item, product: options.initial ?? null } : null,
  )

  useEffect(() => {
    if (!item || fetched?.item === item) return
    let cancelled = false
    catalog.load(item)
      .then(product => !cancelled && setFetched({ item, product }))
      .catch(() => !cancelled && setFetched({ item, product: null }))
    return () => {
      cancelled = true
    }
  }, [catalog, item, fetched?.item])

  // Put the product into the widgets' cache so it tracks availability for the chosen dates.
  useEffect(() => {
    const runtime = state.ready ? embedRuntime() : null
    if (!runtime || !item || isProductId(item) || runtime.item(item)) return
    void loadSlugs(runtime, [item])
  }, [state.ready, item])

  const fallback = fetched?.item === item ? fetched.product : null
  const live = productLiveState(item, fallback, state)
  const product = live.live ?? fallback
  const withProduct = (action: (id: string) => void) => {
    const runtime = embedRuntime()
    if (product && runtime) action(product.id)
  }

  return {
    product,
    pending: !product && fetched?.item !== item,
    ready: state.ready,
    price: live.price,
    hasDates: live.hasDates,
    available: live.available,
    soldOut: live.soldOut,
    inCart: live.inCart,
    add: (quantity = 1, variant) => (product ? addToCart(product.id, quantity, variant) : Promise.resolve(false)),
    setQuantity: (quantity, variant) => withProduct(id => (variant ? embedRuntime()?.setQuantity(id, quantity, variant) : embedRuntime()?.setQuantity(id, quantity))),
    remove: variant => withProduct(id => (variant ? embedRuntime()?.remove(id, variant) : embedRuntime()?.remove(id))),
  }
}

export interface RequiplyProductProps extends UseRequiplyProductOptions {
  /** The product slug or id. */
  item: string
  /** Renders the product in your own markup. */
  children: (product: UseRequiplyProduct) => ReactNode
}

/**
 * Renders nothing itself: hands its render function the product and the cart actions.
 *
 * @example
 * <RequiplyProduct item="festival-tent">
 *   {({ product, price, available, inCart, add }) => product && (
 *     <article>
 *       <h3>{product.name}</h3>
 *       <p>{price ?? product.price}</p>
 *       <button disabled={available === 0} onClick={() => add()}>Rent ({inCart})</button>
 *     </article>
 *   )}
 * </RequiplyProduct>
 */
export function RequiplyProduct({ item, initial, children }: RequiplyProductProps) {
  return <>{children(useRequiplyProduct(item, { initial }))}</>
}

