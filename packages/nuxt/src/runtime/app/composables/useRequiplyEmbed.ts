import { computed, readonly, type ComputedRef, type Ref } from 'vue'
import { useState } from '#app'
import type { RequiplyCart } from '../../types'
import { embedRuntime, emptyCart, rescanEmbed, type EmbedRuntime } from '../embed'

export interface UseRequiplyEmbed {
  /** True once the booking widgets have loaded the organization and restored the cart. */
  ready: Readonly<Ref<boolean>>
  /** The visitor's cart, kept in sync with the widgets. Empty on the server. */
  cart: Readonly<Ref<RequiplyCart>>
  /** Number of units in the cart, for a badge on your own cart button. */
  count: ComputedRef<number>
  /**
   * Adds a product by its slug or id, the same way "Add to booking" does: it asks for dates
   * first when the organization starts bookings from dates, and opens the cart afterwards.
   * @returns False when the widgets have not loaded or the product is unknown or hidden.
   */
  addToCart(item: string, quantity?: number): Promise<boolean>
  /** Sets a product's quantity by its id; 0 removes it. */
  setQuantity(groupId: string, quantity: number): void
  /** Removes a product by its id. */
  remove(groupId: string): void
  /** Empties the cart. */
  clear(): void
  /** Sets the rental period (ISO date-times in the organization's time zone), or clears it with nulls. */
  setDates(startDate: string | null, endDate: string | null): void
  /** Opens the cart drawer. */
  openCart(): void
  /** Opens the rental period picker. */
  openDatePicker(): void
  /** Opens the call window with the organization's phone numbers. */
  openCall(): void
  /** Takes the visitor to checkout in the booking portal with the cart, or to the booking page when it is empty. */
  checkout(): Promise<void>
  /** Resolves with the widget runtime once it has loaded, for anything this composable does not cover. */
  whenReady(): Promise<EmbedRuntime>
  /** Mounts widgets placed by hand, e.g. through `v-html`; the components do this on their own. */
  rescan(): void
}

/**
 * Drives the booking widgets from your own UI: a cart badge in the site header, "Book" on
 * a custom product card, a dates field in a hero section. Needs `requiply.org` and the
 * widgets on (the default). Actions do nothing on the server and before the widgets load.
 */
export function useRequiplyEmbed(): UseRequiplyEmbed {
  const ready = useState<boolean>('requiply:embed-ready', () => false)
  const cart = useState<RequiplyCart>('requiply:embed-cart', emptyCart)

  const whenReady = () => new Promise<EmbedRuntime>((resolve) => {
    const runtime = embedRuntime()
    if (runtime) return resolve(runtime)
    if (typeof document === 'undefined') return
    document.addEventListener('requiply:ready', () => {
      const booted = embedRuntime()
      if (booted) resolve(booted)
    }, { once: true })
  })

  const withRuntime = (action: (runtime: EmbedRuntime) => void) => {
    const runtime = embedRuntime()
    if (runtime) action(runtime)
  }

  return {
    ready: readonly(ready),
    cart: readonly(cart) as Readonly<Ref<RequiplyCart>>,
    count: computed(() => cart.value.count),
    async addToCart(item, quantity = 1) {
      const runtime = embedRuntime()
      if (!runtime || !item) return false
      let product = runtime.itemById(item) ?? runtime.item(item)
      if (!product) {
        await runtime.loadBySlugs([item])
        product = runtime.item(item)
      }
      if (!product && /^[0-9a-f-]{36}$/i.test(item)) {
        await runtime.readCatalog({ ids: [item], includeSale: true })
        product = runtime.itemById(item)
      }
      if (!product) return false
      runtime.requestAdd(product.id, quantity)
      return true
    },
    setQuantity: (groupId, quantity) => withRuntime(runtime => runtime.setQuantity(groupId, quantity)),
    remove: groupId => withRuntime(runtime => runtime.remove(groupId)),
    clear: () => withRuntime(runtime => runtime.clear()),
    setDates: (startDate, endDate) => withRuntime(runtime => runtime.setDates(startDate, endDate)),
    openCart: () => withRuntime(runtime => runtime.ui.openCart?.()),
    openDatePicker: () => withRuntime(runtime => runtime.ui.openDatePicker?.()),
    openCall: () => withRuntime(runtime => runtime.ui.openCall?.()),
    async checkout() {
      const runtime = embedRuntime()
      if (runtime) await runtime.openPortal()
    },
    whenReady,
    rescan: rescanEmbed,
  }
}
