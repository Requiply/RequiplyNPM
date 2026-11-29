import { RequiplyClient } from '@requiply/api-sdk'
import { useNuxtApp, useRuntimeConfig } from '#app'

type AppWithClient = ReturnType<typeof useNuxtApp> & { _requiplyClient?: RequiplyClient }

/**
 * The Requiply API client with the publishable key, for pages and components. It works in
 * the browser and during server rendering, and reaches what a publishable key may read:
 * the organization, catalog, availability, prices and booking requests. Use
 * `useRequiplyServer()` in server routes for everything else.
 *
 * @example
 * const requiply = useRequiply()
 * const { data } = await useAsyncData('tents', () => requiply.inventory.list({ search: 'tent' }))
 */
export function useRequiply(): RequiplyClient {
  const nuxtApp = useNuxtApp() as AppWithClient
  if (nuxtApp._requiplyClient) return nuxtApp._requiplyClient

  const config = useRuntimeConfig().public.requiply
  if (!config.publishableKey) {
    throw new Error('[requiply] useRequiply() needs a publishable key: set `requiply.publishableKey` in nuxt.config or NUXT_PUBLIC_REQUIPLY_PUBLISHABLE_KEY. Create one in Requiply under Settings > API keys.')
  }
  nuxtApp._requiplyClient = new RequiplyClient({ apiKey: config.publishableKey, baseUrl: config.apiUrl })
  return nuxtApp._requiplyClient
}
