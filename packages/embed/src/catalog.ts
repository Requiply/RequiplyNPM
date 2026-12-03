import { resolveConfig } from './script.js'
import { isProductId } from './runtime.js'
import type { RequiplyConfig, RequiplyProduct } from './types.js'

/** Slugs and ids per catalog request; the API takes up to 200. */
const CHUNK = 100

type Fetch = typeof globalThis.fetch

/**
 * Reads products from the booking portal's public catalog (no API key needed), by slug or
 * id, in one request per 100. Works on the server, e.g. in a React Server Component or a
 * loader, to server-render products for search engines.
 */
export async function fetchProducts(config: RequiplyConfig, items: string[], fetcher: Fetch = globalThis.fetch): Promise<RequiplyProduct[]> {
  const { apiUrl, org } = resolveConfig(config)
  const unique = [...new Set(items.filter(Boolean))]
  const url = `${apiUrl}/api/portal/v1/orgs/${encodeURIComponent(org)}/catalog`
  const pages = await Promise.all(Array.from({ length: Math.ceil(unique.length / CHUNK) }, async (_, index) => {
    const chunk = unique.slice(index * CHUNK, (index + 1) * CHUNK)
    const query = new URLSearchParams({ includeSale: '1' })
    const slugs = chunk.filter(item => !isProductId(item))
    const ids = chunk.filter(isProductId)
    if (slugs.length) query.set('slugs', slugs.join(','))
    if (ids.length) query.set('ids', ids.join(','))
    const response = await fetcher(`${url}?${query}`, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(`[requiply] Catalog request failed with status ${response.status}`)
    return (await response.json() as { items: RequiplyProduct[] }).items
  }))
  return pages.flat()
}

/** The product a slug or id names among catalog results. */
export function findProduct(products: RequiplyProduct[], item: string): RequiplyProduct | null {
  return products.find(product => (isProductId(item) ? product.id : product.slug) === item) ?? null
}

/**
 * A product reader that batches every `load()` made in the same tick into one catalog
 * request, so a grid of headless product cards costs one request.
 */
export function createCatalogLoader(config: RequiplyConfig, fetcher: Fetch = globalThis.fetch) {
  let pending: { items: Set<string>, result: Promise<RequiplyProduct[]> } | null = null
  return {
    load(item: string): Promise<RequiplyProduct | null> {
      if (!item) return Promise.resolve(null)
      if (!pending) {
        const batch = { items: new Set<string>(), result: Promise.resolve([] as RequiplyProduct[]) }
        batch.result = Promise.resolve().then(() => {
          pending = null
          return fetchProducts(config, [...batch.items], fetcher)
        })
        pending = batch
      }
      pending.items.add(item)
      return pending.result.then(products => findProduct(products, item))
    },
  }
}

export type CatalogLoader = ReturnType<typeof createCatalogLoader>
