<template>
  <section>
    <h1>Rent equipment for your event</h1>
    <p>Choose dates, then add what you need. Checkout happens in the booking portal.</p>
    <RequiplyDatePicker />

    <h2>Popular</h2>
    <p v-if="error">
      Could not load products: {{ error.message }}
    </p>
    <div class="grid">
      <article
        v-for="product in data?.items ?? []"
        :key="product.id"
        class="product"
      >
        <!-- The image box keeps its size without a photo, so the rows stay level. -->
        <div class="product__img">
          <img
            v-if="product.imageUrl"
            :src="product.imageUrl"
            :alt="product.name"
          >
        </div>
        <NuxtLink :to="`/products/${product.slug}`">
          <h3>{{ product.name }}</h3>
        </NuxtLink>
        <p class="price">
          {{ product.basePrice }} {{ product.currency }} / {{ product.priceType }}
        </p>
        <RequiplyBookButton
          v-if="product.slug"
          :item="product.slug"
        />
        <button
          type="button"
          class="quick-add"
          @click="quickAdd(product.id)"
        >
          Quick add (composable)
        </button>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
const requiply = useRequiply()
const { addToCart } = useRequiplyEmbed()

// Server-rendered with the publishable key, so crawlers see names and prices.
const { data, error } = await useAsyncData('popular', () => requiply.inventory.list({ limit: 6 }))

async function quickAdd(id: string) {
  await addToCart(id)
}
</script>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.product { background: #fff; border: 1px solid #e4e7eb; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.product__img { aspect-ratio: 4 / 3; background: #f3f4f6; border-radius: 8px; overflow: hidden; }
.product__img img { display: block; width: 100%; height: 100%; object-fit: contain; }
.product h3 { margin: 0; font-size: 16px; line-height: 1.3; height: calc(2 * 1.3em); color: #1f2933; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
/* The widget and the link under it sit at the bottom, so every card's button lines up. */
.product .requiply-button { margin-top: auto; }
.price { margin: 0; color: #52606d; }
.quick-add { align-self: flex-start; border: 0; background: none; color: #2563eb; cursor: pointer; padding: 0; }
</style>
