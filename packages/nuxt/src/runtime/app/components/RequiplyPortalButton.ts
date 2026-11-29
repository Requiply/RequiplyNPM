import { definePlaceholder } from '../placeholder'

/**
 * "Book online": takes the visitor to checkout with the cart, or to the booking page.
 *
 * @example <RequiplyPortalButton label="Book now" ghost />
 */
export default definePlaceholder('RequiplyPortalButton', 'requiply-portal-button', {
  label: { type: String, default: undefined },
  /** Outlined instead of filled. */
  ghost: { type: Boolean, default: false },
}, props => ({ label: props.label, style: props.ghost ? 'ghost' : undefined }), 'span')
