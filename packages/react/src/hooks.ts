'use client'

import type { RequiplyClient } from '@requiply/api-sdk'
import {
  addToCart, embedRuntime, getEmbedSnapshot, getServerEmbedSnapshot, rescanEmbed, subscribeEmbed, whenEmbedReady,
  type EmbedRuntime, type EmbedSnapshot, type RequiplyCart,
} from '@requiply/embed'
import { useSyncExternalStore } from 'react'
import { useRequiplyContext } from './provider.js'

/**
 * The Requiply API client with the provider's publishable key: organization, categories,
 * services, catalog, kits, availability, prices and booking requests. Secret-key calls
 * (bookings, clients, reports) belong in server code with `@requiply/api-sdk` directly.
 */
export function useRequiply(): RequiplyClient {
  return useRequiplyContext().client()
}

/** The widgets' state, hydration-safe: not ready and empty on the server and during hydration. */
export function useEmbedSnapshot(): EmbedSnapshot {
  return useSyncExternalStore(subscribeEmbed, getEmbedSnapshot, getServerEmbedSnapshot)
}

function withRuntime(action: (runtime: EmbedRuntime) => void): void {
  const runtime = embedRuntime()
  if (runtime) action(runtime)
}

export interface UseRequiplyCart {
  /** True once the widgets loaded, right after hydration. */
  ready: boolean
  /** Items, kits, products for sale, services, dates and the unit count. Empty on the server. */
  cart: RequiplyCart
  /** Number of units in the cart, for a badge on your own cart button. */
  count: number
  /** Adds like "Add to booking": asks for dates first when bookings start from dates, then opens the cart. */
  addToCart: (item: string, quantity?: number) => Promise<boolean>
  setQuantity: (groupId: string, quantity: number) => void
  remove: (groupId: string) => void
  clear: () => void
  /** ISO date-times in the organization's time zone, or nulls to clear. */
  setDates: (startDate: string | null, endDate: string | null) => void
  openCart: () => void
  openDatePicker: () => void
  openCall: () => void
  /** Checkout in the booking portal with the cart, or the booking page when it is empty. */
  checkout: () => Promise<void>
  /** The widget runtime once it loaded, for anything else. */
  whenReady: () => Promise<EmbedRuntime>
  /** Mounts placeholders inserted outside React (e.g. `dangerouslySetInnerHTML`). */
  rescan: () => void
}

/**
 * The visitor's cart and the widget actions, for your own cart button, "Book" links or a
 * dates field. Works anywhere under `<RequiplyProvider>` (or on any page that loads the
 * widget script).
 */
export function useRequiplyCart(): UseRequiplyCart {
  const state = useEmbedSnapshot()
  return {
    ready: state.ready,
    cart: state.cart,
    count: state.cart.count,
    addToCart,
    setQuantity: (groupId, quantity) => withRuntime(runtime => runtime.setQuantity(groupId, quantity)),
    remove: groupId => withRuntime(runtime => runtime.remove(groupId)),
    clear: () => withRuntime(runtime => runtime.clear()),
    setDates: (startDate, endDate) => withRuntime(runtime => runtime.setDates(startDate, endDate)),
    openCart: () => withRuntime(runtime => runtime.ui.openCart?.()),
    openDatePicker: () => withRuntime(runtime => runtime.ui.openDatePicker?.()),
    openCall: () => withRuntime(runtime => runtime.ui.openCall?.()),
    checkout: async () => {
      const runtime = embedRuntime()
      if (runtime) await runtime.openPortal()
    },
    whenReady: whenEmbedReady,
    rescan: rescanEmbed,
  }
}
