import type { PropType } from 'vue'
import { callAttr, definePlaceholder } from '../placeholder'

/**
 * "Add to booking" for one product: price, quantity, availability for the chosen dates and
 * the button. `item` is the product slug
 * (`slug` in `useRequiply().inventory.list()` results, or the slug lookup in Requiply under
 * Settings > Integrations > Website embed).
 *
 * @example <RequiplyBookButton item="festival-tent-6x12" />
 */
export default definePlaceholder('RequiplyBookButton', 'requiply-button', {
  item: { type: String, required: true },
  /** Call button next to it: `false`/`off`, `true`/`icon`, or `label`. Defaults to the module's `embed.callButton`. */
  call: { type: [Boolean, String] as PropType<boolean | 'off' | 'icon' | 'label'>, default: undefined },
}, props => ({ item: props.item, call: callAttr(props.call) }))
