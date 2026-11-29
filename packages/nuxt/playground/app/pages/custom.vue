<template>
  <section class="custom">
    <h1>Your own UI</h1>
    <p>Cards below are plain Vue markup. The widgets still handle dates, the cart and checkout.</p>
    <RequiplyDatePicker class="dates" />

    <div class="grid">
      <RequiplyProduct
        v-for="item in data?.items ?? []"
        :key="item.id"
        v-slot="{ product, ready, price, hasDates, available, soldOut, inCart, add, setQuantity }"
        :item="item.slug ?? item.id"
      >
        <article
          v-if="product"
          class="tile"
          :class="{ 'tile--out': soldOut }"
        >
          <div class="tile__img">
            <img
              v-if="product.imageUrl"
              :src="product.imageUrl"
              :alt="product.name"
            >
          </div>
          <h3
            class="tile__name"
            :title="product.name"
          >
            {{ product.name }}
          </h3>
          <div class="tile__foot">
            <p class="tile__price">
              {{ price ?? `${product.price} ${item.currency}` }}
              <small v-if="product.kind === 'rental'">/ {{ product.priceType }}</small>
            </p>
            <p class="tile__stock">
              <template v-if="!ready">
                Loading availability…
              </template>
              <template v-else-if="soldOut">
                Booked for your dates
              </template>
              <template v-else-if="hasDates && available !== null">
                {{ available }} free for your dates
              </template>
              <template v-else>
                Pick dates to check availability
              </template>
            </p>
            <div
              v-if="inCart"
              class="tile__action tile__qty"
            >
              <button
                type="button"
                aria-label="One less"
                @click="setQuantity(inCart - 1)"
              >
                −
              </button>
              <span data-testid="tile-qty">{{ inCart }}</span>
              <button
                type="button"
                aria-label="One more"
                :disabled="available !== null && inCart >= available"
                @click="setQuantity(inCart + 1)"
              >
                +
              </button>
            </div>
            <button
              v-else
              type="button"
              class="tile__action tile__add"
              :disabled="!ready || soldOut"
              @click="add()"
            >
              Rent
            </button>
          </div>
        </article>
      </RequiplyProduct>
    </div>

    <h2>A widget restyled with ::part</h2>
    <div class="parted">
      <RequiplyBookButton
        v-if="first"
        :item="first"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
const requiply = useRequiply()
const { data } = await useAsyncData('custom-grid', () => requiply.inventory.list({ limit: 4 }))
const first = computed(() => data.value?.items[1]?.slug ?? null)
</script>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; margin: 20px 0 32px; }
/* Rows line up: the tile fills its cell, the image box and the name take a fixed height
   (a min-height would let the grid size rows by the unclamped name),
   and the footer (price, availability, action) sits at the bottom. */
.tile { box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; height: 100%; padding: 14px; background: #fff; border: 2px solid #1f2933; box-shadow: 6px 6px 0 #1f6f5c; }
.tile--out { opacity: .55; }
/* overflow: hidden keeps the box at 4:3 whatever the photo's own size. */
.tile__img { aspect-ratio: 4 / 3; overflow: hidden; background: #fff; }
.tile__img img { display: block; width: 100%; height: 100%; object-fit: contain; }
.tile__name { margin: 4px 0 0; font-size: 15px; line-height: 1.3; height: calc(2 * 1.3em); text-transform: uppercase; letter-spacing: .04em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tile__foot { margin-top: auto; display: flex; flex-direction: column; gap: 6px; }
.tile__price { margin: 0; font-size: 20px; font-weight: 800; }
.tile__price small { font-size: 12px; font-weight: 400; }
.tile__stock { margin: 0; font-size: 13px; color: #52606d; }
/* The button and the stepper share one size, so adding a product moves nothing. */
.tile__action { box-sizing: border-box; height: 42px; width: 100%; border: 2px solid #1f2933; background: #f5d547; font-weight: 700; }
.tile__add { cursor: pointer; }
.tile__add:disabled { opacity: .5; cursor: not-allowed; }
.tile__qty { display: grid; grid-template-columns: 42px 1fr 42px; align-items: center; background: #fff; }
.tile__qty button { height: 100%; border: 0; background: #f5d547; font-weight: 700; cursor: pointer; }
.tile__qty button:disabled { opacity: .4; cursor: not-allowed; }
.tile__qty span { text-align: center; font-weight: 700; }
.parted { max-width: 360px; }
/* Widget internals from scoped page CSS: each rq- class is a part without the prefix. */
.parted .requiply-button::part(btn) { background: #f5d547; color: #1f2933; border: 2px solid #1f2933; border-radius: 0; box-shadow: 4px 4px 0 #1f6f5c; }
.parted .requiply-button::part(stepper) { border: 2px solid #1f2933; border-radius: 0; }
.parted .requiply-button::part(price__amount) { font-size: 24px; color: #1f6f5c; }
</style>
