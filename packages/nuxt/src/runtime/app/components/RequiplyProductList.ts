import type { PropType } from 'vue'
import { definePlaceholder } from '../placeholder'

/**
 * A grid of product cards, optionally one category, with an optional search field.
 *
 * @example <RequiplyProductList category="7c0e2c4e-..." :limit="12" show-search />
 */
export default definePlaceholder('RequiplyProductList', 'requiply-list', {
  /** Category id (`categories.list()`); its subcategories are included. */
  category: { type: String, default: undefined },
  /** Most products to show; all when unset. */
  limit: { type: Number, default: undefined },
  /** Initial search text. */
  search: { type: String, default: undefined },
  /** Shows a search field above the grid. */
  showSearch: { type: Boolean, default: false },
  /** Rentals (default), products for sale, or both. */
  kind: { type: String as PropType<'rental' | 'sale' | 'all'>, default: undefined },
}, props => ({
  category: props.category,
  limit: props.limit,
  search: props.search,
  showSearch: props.showSearch ? 'true' : undefined,
  kind: props.kind,
}))
