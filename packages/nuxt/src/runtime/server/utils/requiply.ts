import type { RequiplyClient } from '@requiply/api-sdk'
import { useRuntimeConfig, type RequestEvent } from 'nuxt/server'
import { requiplyServerClient } from '../client'

/**
 * The Requiply API client with the secret key, for server routes and server middleware. A
 * secret key reaches everything the organization's API allows: bookings, clients, sales,
 * reports and inventory edits. Never return its raw results to the browser without picking
 * the fields the page needs.
 *
 * This variant runs on any server runtime through `nuxt/server` (Nuxt 4.6+, Nuxt 5, Nitro v3
 * and other builders); Nitro 2 hosts get `requiply.legacy.ts`.
 *
 * @param _event The request. Accepted for symmetry with the Nitro 2 variant; runtime config is
 * read for the current request either way.
 * @example
 * export default defineEventHandler(async (event) => {
 *   const requiply = useRequiplyServer(event)
 *   return requiply.reports.revenue({ groupBy: 'month' })
 * })
 */
export function useRequiplyServer(_event?: Pick<RequestEvent, 'context'>): RequiplyClient {
  return requiplyServerClient(useRuntimeConfig())
}
