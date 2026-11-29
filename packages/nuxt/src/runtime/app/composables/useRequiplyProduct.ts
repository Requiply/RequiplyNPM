import { computed, toValue, watch, type ComputedRef, type MaybeRefOrGetter, type Ref } from 'vue'
import { useAsyncData, useNuxtApp, useRuntimeConfig, useState } from '#app'
import type { RequiplyProduct } from '../../types'
import { embedRuntime, loadSlugs } from '../embed'
import { useRequiplyEmbed } from './useRequiplyEmbed'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Slugs and ids per catalog request; the API takes up to 200. */
const CHUNK = 100

interface CatalogBatch {
  slugs: Set<string>
  ids: Set<string>
  result: Promise<RequiplyProduct[]>
}

type AppWithBatch = ReturnType<typeof useNuxtApp> & { _requiplyCatalogBatch?: CatalogBatch }

/**
 * Reads products from the booking portal's public catalog, batching every call made in the
 * same tick of the same app (one page render: all `<RequiplyProduct>` of a grid) into one
 * request per 100 products.
 */
function fetchCatalogProduct(
  app: AppWithBatch,
  config: { apiUrl: string, org: string },
  key: string,
): Promise<RequiplyProduct | null> {
  let batch = app._requiplyCatalogBatch
  if (!batch) {
    const created: CatalogBatch = { slugs: new Set(), ids: new Set(), result: Promise.resolve([]) }
    created.result = Promise.resolve().then(async () => {
      app._requiplyCatalogBatch = undefined
      const wanted = [...[...created.slugs].map(value => ['slugs', value] as const), ...[...created.ids].map(value => ['ids', value] as const)]
      const url = `${config.apiUrl.replace(/\/+$/, '')}/api/portal/v1/orgs/${encodeURIComponent(config.org)}/catalog`
      const pages = await Promise.all(Array.from({ length: Math.ceil(wanted.length / CHUNK) }, (_, index) => {
        const chunk = wanted.slice(index * CHUNK, (index + 1) * CHUNK)
        const slugs = chunk.filter(([kind]) => kind === 'slugs').map(([, value]) => value)
        const ids = chunk.filter(([kind]) => kind === 'ids').map(([, value]) => value)
        return $fetch<{ items: RequiplyProduct[] }>(url, {
          query: { ...(slugs.length ? { slugs: slugs.join(',') } : {}), ...(ids.length ? { ids: ids.join(',') } : {}), includeSale: '1' },
        })
      }))
      return pages.flatMap(page => page.items)
    })
    app._requiplyCatalogBatch = created
    batch = created
  }
  const byId = UUID.test(key)
  ;(byId ? batch.ids : batch.slugs).add(key)
  return batch.result.then(items => items.find(product => (byId ? product.id : product.slug) === key) ?? null)
}

export interface UseRequiplyProduct {
  /**
   * The product: server-rendered from the booking portal's public catalog, then the widgets'
   * live copy once they load, with availability for the chosen dates. Null when unknown or
   * hidden from clients.
   */
  product: ComputedRef<RequiplyProduct | null>
  /** True while the server-side read is running. */
  pending: Ref<boolean>
  /** True once the widgets have loaded; the values below are only live from then on. */
  ready: Readonly<Ref<boolean>>
  /** The base price formatted in the organization's currency and the visitor's language; null before `ready`. */
  price: ComputedRef<string | null>
  /** Whether the visitor has chosen rental dates. */
  hasDates: ComputedRef<boolean>
  /**
   * Units that can still be booked: free units for the chosen dates (stock for products for
   * sale, all units before dates are chosen). Null when unknown or unlimited.
   */
  available: ComputedRef<number | null>
  /** True when the dates are chosen and none is free. */
  soldOut: ComputedRef<boolean>
  /** Units of this product in the cart. */
  inCart: ComputedRef<number>
  /** Adds like "Add to booking": asks for dates first when bookings start from dates, then opens the cart. */
  add(quantity?: number): Promise<boolean>
  /** Sets the quantity in the cart; 0 removes it. */
  setQuantity(quantity: number): void
  remove(): void
}

/**
 * Everything to build your own product card or page in Vue while the widgets keep handling
 * dates, the cart and checkout. `item` is the product slug or id.
 *
 * @example
 * const { product, price, available, inCart, add } = useRequiplyProduct(() => route.params.slug as string)
 */
export function useRequiplyProduct(item: MaybeRefOrGetter<string>): UseRequiplyProduct {
  const config = useRuntimeConfig().public.requiply
  const app = useNuxtApp() as AppWithBatch
  const embed = useRequiplyEmbed()
  const version = useState<number>('requiply:embed-version', () => 0)
  const key = computed(() => toValue(item) ?? '')

  const { data, pending } = useAsyncData(
    () => `requiply-product:${key.value}`,
    () => (key.value && config.org ? fetchCatalogProduct(app, config, key.value) : Promise.resolve(null)),
    { default: () => null },
  )

  const live = computed<RequiplyProduct | null>(() => {
    void version.value
    const runtime = embed.ready.value ? embedRuntime() : null
    if (!runtime || !key.value) return null
    return UUID.test(key.value) ? runtime.itemById(key.value) : runtime.item(key.value)
  })

  // Put the product into the runtime's cache so it tracks availability for the chosen dates.
  if (import.meta.client) {
    watch([embed.ready, key], async ([ready, current]) => {
      const runtime = ready ? embedRuntime() : null
      if (!runtime || !current || UUID.test(current) || runtime.item(current)) return
      await loadSlugs(runtime, [current])
    }, { immediate: true })
  }

  const product = computed(() => live.value ?? data.value)
  const runtime = () => (embed.ready.value ? embedRuntime() : null)

  const available = computed(() => {
    void version.value
    const current = live.value
    const rt = runtime()
    return current && rt ? rt.maxQuantity(current.id) : null
  })
  const hasDates = computed(() => Boolean(embed.cart.value.startDate && embed.cart.value.endDate))
  const inCart = computed(() => {
    const id = product.value?.id
    if (!id) return 0
    const cart = embed.cart.value
    return cart.items.find(line => line.groupId === id)?.quantity
      ?? cart.saleLines.find(line => line.saleItemId === id)?.quantity
      ?? 0
  })

  return {
    product,
    pending,
    ready: embed.ready,
    price: computed(() => {
      void version.value
      const rt = runtime()
      return rt && product.value ? rt.price(product.value.price) : null
    }),
    hasDates,
    available,
    soldOut: computed(() => (product.value?.kind === 'sale' || hasDates.value) && available.value === 0),
    inCart,
    add: (quantity = 1) => (product.value ? embed.addToCart(product.value.id, quantity) : Promise.resolve(false)),
    setQuantity: (quantity) => {
      if (product.value) embed.setQuantity(product.value.id, quantity)
    },
    remove: () => {
      if (product.value) embed.remove(product.value.id)
    },
  }
}
