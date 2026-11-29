import { defineComponent, h, type ComponentObjectPropsOptions, type ExtractPropTypes, type SlotsType, type VNode } from 'vue'

type Attrs = Record<string, string | number | boolean | null | undefined>

/**
 * Defines a component that renders one booking widget placeholder, an element with the
 * widget's class and `data-*` options that the widget runtime fills in (inside a shadow
 * root, so site styles do not leak in). The default slot renders inside the placeholder as
 * server-side fallback, e.g. a price or a link to the booking page for crawlers and
 * visitors without JavaScript; the widget covers it once mounted.
 *
 * The element is keyed by its attributes, so changing a prop (another product on the same
 * page component) replaces it and the runtime mounts the new one.
 */
export function definePlaceholder<P extends ComponentObjectPropsOptions>(
  name: string,
  className: string,
  props: P,
  attrs: (props: ExtractPropTypes<P>) => Attrs,
  tag: 'div' | 'span' = 'div',
) {
  return defineComponent({
    name,
    inheritAttrs: true,
    props,
    slots: Object as SlotsType<{ default?: () => VNode[] }>,
    setup(componentProps, { slots }) {
      return () => {
        const data = dataAttributes(attrs(componentProps as unknown as ExtractPropTypes<P>))
        return h(tag, { key: JSON.stringify(data), class: className, ...data }, slots.default?.())
      }
    },
  })
}

/** `{ item: 'tent' }` → `{ 'data-item': 'tent' }`, leaving out empty values. */
export function dataAttributes(attrs: Attrs): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === '') continue
    out[`data-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`] = String(value)
  }
  return out
}

/** Boolean-ish call option → the placeholder's `data-call` value. */
export function callAttr(call: boolean | 'off' | 'icon' | 'label' | undefined): string | undefined {
  if (call === undefined) return undefined
  if (call === false) return 'off'
  if (call === true) return 'icon'
  return call
}
