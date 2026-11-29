// Stands in for the booking portal's public catalog (the module reads it for <RequiplyProduct>).

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const tent = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Festival tent',
    sku: 'TENT',
    slug: 'festival-tent',
    kind: 'rental',
    price: 500,
    priceType: 'day',
    depositAmount: null,
    description: null,
    categoryId: null,
    categoryName: null,
    imageUrl: null,
    images: [],
    totalQuantity: 3,
    availableQuantity: null,
    pricingTiers: [],
    properties: [],
  }
  catalogCalls.push({ slugs: String(query.slugs ?? ''), ids: String(query.ids ?? '') })
  const wanted = new Set([...String(query.slugs ?? '').split(','), ...String(query.ids ?? '').split(',')])
  return { items: wanted.has(tent.slug) || wanted.has(tent.id) ? [tent] : [], categories: [], properties: [] }
})
