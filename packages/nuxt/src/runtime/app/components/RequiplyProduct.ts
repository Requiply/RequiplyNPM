import { defineComponent, type SlotsType, type VNode } from 'vue'
import { useRequiplyProduct, type UseRequiplyProduct } from '../composables/useRequiplyProduct'

type Unwrapped = {
  [K in keyof UseRequiplyProduct]: UseRequiplyProduct[K] extends { value: infer V } ? V : UseRequiplyProduct[K]
}

/**
 * Renders nothing of its own: it hands its slot the product and the cart actions, for a card
 * or product page in your own markup. Server-rendered from the public catalog; availability
 * for the chosen dates, the formatted price and the cart quantity arrive once the widgets load.
 *
 * @example
 * <RequiplyProduct item="festival-tent" v-slot="{ product, price, available, inCart, add }">
 *   <h3>{{ product?.name }}</h3>
 *   <p>{{ price ?? product?.price }}</p>
 *   <button :disabled="available === 0" @click="add()">Rent ({{ inCart }})</button>
 * </RequiplyProduct>
 */
export default defineComponent({
  name: 'RequiplyProduct',
  props: {
    /** The product slug or id. */
    item: { type: String, required: true },
  },
  slots: Object as SlotsType<{ default: (state: Unwrapped) => VNode[] }>,
  setup(props, { slots }) {
    const state = useRequiplyProduct(() => props.item)
    return () => slots.default?.({
      product: state.product.value,
      pending: state.pending.value,
      ready: state.ready.value,
      price: state.price.value,
      hasDates: state.hasDates.value,
      available: state.available.value,
      soldOut: state.soldOut.value,
      inCart: state.inCart.value,
      add: state.add,
      setQuantity: state.setQuantity,
      remove: state.remove,
    })
  },
})
