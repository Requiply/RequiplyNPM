import { definePlaceholder } from '../placeholder'

/**
 * A call button that opens the call window with the phone numbers (`embed.phones`, else the
 * organization's phone) and, optionally, working hours.
 *
 * @example <RequiplyCallButton icon-only />
 */
export default definePlaceholder('RequiplyCallButton', 'requiply-call-button', {
  label: { type: String, default: undefined },
  /** The phone icon alone. */
  iconOnly: { type: Boolean, default: false },
}, props => ({ label: props.label, style: props.iconOnly ? 'icon' : undefined }), 'span')
