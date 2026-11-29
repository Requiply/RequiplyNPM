import { definePlaceholder } from '../placeholder'

/**
 * The product's price per rental length (pricing tiers), as a small table.
 *
 * @example <RequiplyPriceTiers item="festival-tent-6x12" />
 */
export default definePlaceholder('RequiplyPriceTiers', 'requiply-tiers', {
  item: { type: String, required: true },
}, props => ({ item: props.item }))
