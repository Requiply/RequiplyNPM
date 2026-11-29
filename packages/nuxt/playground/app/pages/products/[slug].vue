<template>
  <section class="product-page">
    <RequiplyProductCard :item="slug">
      <!-- Server-rendered fallback, covered by the widget once it loads. -->
      <h1>{{ product?.name ?? slug }}</h1>
    </RequiplyProductCard>
    <aside>
      <h2>Prices for longer rentals</h2>
      <RequiplyPriceTiers :item="slug" />
      <RequiplyCallButton />
    </aside>
  </section>
</template>

<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))
const requiply = useRequiply()

// Server-rendered name for the title and crawlers; the widget covers the fallback once it loads.
const { data: product } = await useAsyncData(
  () => `product-${slug.value}`,
  async () => (await requiply.inventory.list({ slugs: [slug.value] })).items[0] ?? null,
)

useSeoMeta({ title: () => product.value?.name ?? 'Product' })
</script>

<style scoped>
.product-page { display: grid; grid-template-columns: minmax(0, 360px) 1fr; gap: 24px; align-items: start; }
@media (max-width: 720px) { .product-page { grid-template-columns: 1fr; } }
</style>
