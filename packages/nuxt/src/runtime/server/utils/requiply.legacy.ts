import type { RequiplyClient } from '@requiply/api-sdk'
import type { H3Event } from 'h3'
import { useRuntimeConfig } from 'nitropack/runtime'
import { requiplyServerClient } from '../client'

/**
 * The Requiply API client with the secret key, for server routes, server middleware and
 * Nitro tasks, on hosts running Nitro 2 (`nitropack`). Other hosts get `requiply.ts`, which
 * builds on `nuxt/server`.
 *
 * @param event The request, so runtime config overrides per environment apply. Optional in tasks.
 */
export function useRequiplyServer(event?: H3Event): RequiplyClient {
  return requiplyServerClient(useRuntimeConfig(event))
}
