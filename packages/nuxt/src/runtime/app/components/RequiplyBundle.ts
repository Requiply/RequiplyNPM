import { definePlaceholder } from '../placeholder'

/**
 * A kit (bundle) card with its parts, price and "Add to booking". `bundle` is the bundle id.
 *
 * @example <RequiplyBundle bundle="6b1f..." />
 */
export default definePlaceholder('RequiplyBundle', 'requiply-bundle', {
  bundle: { type: String, required: true },
}, props => ({ bundle: props.bundle }))
