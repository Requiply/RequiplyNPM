import { RequiplyClient } from '@requiply/api-sdk'

const clients = new Map<string, RequiplyClient>()

/**
 * The slice of runtime config the server client reads, the same under every server runtime.
 * The index signature lets each runtime's own config type (Nitro 2, Nitro 3, `nuxt/server`)
 * be passed as it is.
 */
export interface RequiplyServerConfig {
  [key: string]: unknown
  requiply?: { secretKey?: string }
  public?: { requiply?: { apiUrl?: string } }
}

/**
 * The secret-key client for a runtime config, reused per API address and key. Shared by the
 * `nuxt/server` and Nitro 2 variants of `useRequiplyServer()`, so it imports no server API.
 */
export function requiplyServerClient(config: RequiplyServerConfig): RequiplyClient {
  const secretKey = config.requiply?.secretKey
  if (!secretKey) {
    throw new Error('[requiply] useRequiplyServer() needs a secret key: set NUXT_REQUIPLY_SECRET_KEY (or `requiply.secretKey` in nuxt.config). Create one in Requiply under Settings > API keys.')
  }
  if (!secretKey.startsWith('rq_sk_')) {
    throw new Error('[requiply] NUXT_REQUIPLY_SECRET_KEY does not hold a secret key (rq_sk_...).')
  }
  const baseUrl = config.public?.requiply?.apiUrl
  const cacheKey = `${baseUrl}\n${secretKey}`
  let client = clients.get(cacheKey)
  if (!client) {
    client = new RequiplyClient({ apiKey: secretKey, baseUrl })
    clients.set(cacheKey, client)
  }
  return client
}
