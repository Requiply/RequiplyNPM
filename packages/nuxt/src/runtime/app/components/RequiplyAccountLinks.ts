import { definePlaceholder } from '../placeholder'

/**
 * "Sign in" and "Register" links to the customer's booking portal account; once signed in,
 * their initials linking to the account.
 *
 * @example <RequiplyAccountLinks hide-register />
 */
export default definePlaceholder('RequiplyAccountLinks', 'requiply-account-links', {
  loginLabel: { type: String, default: undefined },
  registerLabel: { type: String, default: undefined },
  hideRegister: { type: Boolean, default: false },
  /** Shows the customer's first name next to the initials. */
  showName: { type: Boolean, default: false },
}, props => ({
  loginLabel: props.loginLabel,
  registerLabel: props.registerLabel,
  hideRegister: props.hideRegister ? 'true' : undefined,
  showName: props.showName ? 'true' : undefined,
}), 'span')
