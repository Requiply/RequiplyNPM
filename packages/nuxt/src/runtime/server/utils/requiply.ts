import { RequiplyClient } from '@requiply/api-sdk'
import type { H3Event } from 'h3'
import { useRuntimeConfig } from 'nitropack/runtime'

const clients = new Map<string, RequiplyClient>()

/**
 * The Requiply API client with the secret key, for server routes, server middleware and
 * Nitro tasks. A secret key reaches everything the organization's API allows: bookings,
 * clients, sales, reports and inventory edits. Never return its raw results to the browser
 * without picking the fields the page needs.
 *
 * @param event The request, so runtime config overrides per environment apply. Optional in tasks.
 * @example
 * export default defineEventHandler(async (event) => {
 *   const requiply = useRequiplyServer(event)
 *   return requiply.reports.revenue({ groupBy: 'month' })
 * })
 */
export function useRequiplyServer(event?: H3Event): RequiplyClient {
  const { requiply: privateConfig, public: { requiply: publicConfig } } = useRuntimeConfig(event)
  const secretKey = privateConfig?.secretKey
  if (!secretKey) {
    throw new Error('[requiply] useRequiplyServer() needs a secret key: set NUXT_REQUIPLY_SECRET_KEY (or `requiply.secretKey` in nuxt.config). Create one in Requiply under Settings > API keys.')
  }
  if (!secretKey.startsWith('rq_sk_')) {
    throw new Error('[requiply] NUXT_REQUIPLY_SECRET_KEY does not hold a secret key (rq_sk_...).')
  }
  const baseUrl = publicConfig?.apiUrl
  const cacheKey = `${baseUrl}\n${secretKey}`
  let client = clients.get(cacheKey)
  if (!client) {
    client = new RequiplyClient({ apiKey: secretKey, baseUrl })
    clients.set(cacheKey, client)
  }
  return client
}
