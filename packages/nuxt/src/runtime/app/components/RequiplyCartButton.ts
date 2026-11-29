import { definePlaceholder } from '../placeholder'

/**
 * A cart button with the unit count that opens the cart drawer. Placing one hides the
 * floating cart button.
 *
 * @example <RequiplyCartButton label="Booking" />
 */
export default definePlaceholder('RequiplyCartButton', 'requiply-cart-button', {
  label: { type: String, default: undefined },
}, props => ({ label: props.label }), 'span')
