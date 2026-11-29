import { definePlaceholder } from '../placeholder'

/**
 * A product card: photo, name, price and "Add to booking". `item` is the product slug.
 *
 * @example <RequiplyProductCard item="festival-tent-6x12" />
 */
export default definePlaceholder('RequiplyProductCard', 'requiply-card', {
  item: { type: String, required: true },
}, props => ({ item: props.item }))
