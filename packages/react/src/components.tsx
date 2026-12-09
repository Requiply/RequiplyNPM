import { PLACEHOLDERS, placeholderAttributes, type PlaceholderKind, type PlaceholderProps } from '@requiply/embed'
import { createElement, type CSSProperties, type ReactNode } from 'react'

/** Props every widget component also takes. */
export interface PlaceholderBaseProps {
  /** Server-rendered fallback (a price, a link to the booking page), covered by the widget once it loads. */
  children?: ReactNode
  /** Extra class on the placeholder element; style the widget's insides with `::part()` or theme tokens. */
  className?: string
  style?: CSSProperties
  id?: string
}

/**
 * A component that renders one booking widget placeholder: an element with the widget's
 * class and `data-*` options, which the widget runtime fills in a shadow root. These render
 * on the server too (they are not client components), so they work in React Server
 * Components. The element is keyed by its options, so a changed prop remounts the widget.
 */
function definePlaceholder<K extends PlaceholderKind>(kind: K, displayName: string) {
  function Placeholder(props: PlaceholderProps[K] & PlaceholderBaseProps) {
    const { children, className, style, id, ...options } = props
    const { className: base, tag } = PLACEHOLDERS[kind]
    const attrs = placeholderAttributes(kind, options as unknown as PlaceholderProps[K])
    return createElement(tag, {
      key: JSON.stringify(attrs),
      className: className ? `${base} ${className}` : base,
      style,
      id,
      // The widget runtime marks the element and sets theme variables on it, sometimes before hydration.
      suppressHydrationWarning: true,
      ...attrs,
    }, children)
  }
  Placeholder.displayName = displayName
  return Placeholder
}

/** "Add to booking" for one product: price, availability for the dates, quantity, button. `item` is the product slug. */
export const RequiplyBookButton = definePlaceholder('bookButton', 'RequiplyBookButton')
/** A product card: photo, name, price, availability and "Add to booking". `item` is the product slug. */
export const RequiplyProductCard = definePlaceholder('productCard', 'RequiplyProductCard')
/** A grid of product cards, optionally one category (`category` is its id), with optional search. */
export const RequiplyProductList = definePlaceholder('productList', 'RequiplyProductList')
/** The price per rental length (pricing tiers). `item` is the product slug. */
export const RequiplyPriceTiers = definePlaceholder('priceTiers', 'RequiplyPriceTiers')
/** A kit card with its parts, price and "Add to booking". `bundle` is the bundle id. */
export const RequiplyBundle = definePlaceholder('bundle', 'RequiplyBundle')
/** The rental period field and date picker (working hours, buffers, availability). Fills its container's width. */
export const RequiplyDatePicker = definePlaceholder('datePicker', 'RequiplyDatePicker')
/** A cart button with the unit count; placing one hides the floating cart button. */
export const RequiplyCartButton = definePlaceholder('cartButton', 'RequiplyCartButton')
/** "Book online": checkout with the cart, or the booking page when it is empty. */
export const RequiplyPortalButton = definePlaceholder('portalButton', 'RequiplyPortalButton')
/** "Sign in" and "Register" to the booking portal, or the signed-in customer's initials. */
export const RequiplyAccountLinks = definePlaceholder('accountLinks', 'RequiplyAccountLinks')
/** Opens the call window with the phone numbers and working hours. */
export const RequiplyCallButton = definePlaceholder('callButton', 'RequiplyCallButton')
/**
 * The pickup location choice ("Any location" or one location) of a business with several
 * pickup locations; renders nothing for a business with one. `location` picks one on this
 * page (id, name, city or `any`), `hidden` picks it without showing the choice.
 */
export const RequiplyLocation = definePlaceholder('location', 'RequiplyLocation')
