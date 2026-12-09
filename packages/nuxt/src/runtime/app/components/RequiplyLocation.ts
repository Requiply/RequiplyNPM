import { definePlaceholder } from '../placeholder'

/**
 * The pickup location choice of a business with several pickup locations: "Any location" (the
 * default) or one location, next to the dates. Renders nothing for a business with one
 * location. `location` picks one on this page (its id, name or city such as `kyiv`, or `any`),
 * for a page per location; `hidden` picks it without showing the choice.
 *
 * @example <RequiplyLocation location="kyiv" />
 */
export default definePlaceholder('RequiplyLocation', 'requiply-location', {
  location: { type: String, default: undefined },
  /** Picks `location` without showing the choice. */
  hidden: { type: Boolean, default: false },
}, props => ({ location: props.location, hidden: props.hidden ? 'true' : undefined }))
