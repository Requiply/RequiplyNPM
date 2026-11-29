<template>
  <div
    class="shot"
    :class="`shot--${shot}`"
  >
    <!-- Banner: brand, one line, install command, and the real widgets. -->
    <section
      v-if="shot === 'banner'"
      class="banner"
    >
      <div class="banner__copy">
        <img
          class="banner__logo"
          src="/brand/requiply-logo.svg"
          alt="Requiply"
        >
        <p class="banner__for">
          for
          <img
            src="/brand/nuxt-icon.svg"
            alt=""
          >
          Nuxt
        </p>
        <h1>Rental booking for&nbsp;your Nuxt&nbsp;site</h1>
        <p class="banner__lead">
          Live prices and availability, a cart that checks out in your Requiply booking portal, and the Requiply API on the client and the server.
        </p>
        <code class="banner__cmd">npx nuxt module add @requiply/nuxt</code>
      </div>
      <div class="banner__ui">
        <RequiplyDatePicker />
        <div class="banner__cards">
          <RequiplyProductCard item="blackmagic-studio-camera-4k-plus" />
          <RequiplyProductCard item="rode-nt1" />
        </div>
      </div>
    </section>

    <!-- Your own markup with <RequiplyProduct>. -->
    <section
      v-else-if="shot === 'headless'"
      class="stage"
    >
      <div class="grid4">
        <RequiplyProduct
          v-for="slug in four"
          :key="slug"
          v-slot="{ product, price, hasDates, available, inCart, add, setQuantity, ready }"
          :item="slug"
        >
          <article
            v-if="product"
            class="tile"
          >
            <div class="tile__img">
              <img
                v-if="product.imageUrl"
                :src="product.imageUrl"
                :alt="product.name"
              >
            </div>
            <p class="tile__cat">
              {{ product.categoryName ?? 'Equipment' }}
            </p>
            <h3 class="tile__name">
              {{ product.name }}
            </h3>
            <div class="tile__foot">
              <p class="tile__price">
                {{ price ?? `$${product.price}` }}<small> / {{ product.priceType }}</small>
              </p>
              <p class="tile__status">
                {{ ready && hasDates && available !== null ? `${available} free on your dates` : '\u00a0' }}
              </p>
              <div
                v-if="inCart"
                class="tile__action tile__qty"
              >
                <button
                  type="button"
                  @click="setQuantity(inCart - 1)"
                >
                  −
                </button>
                <span>{{ inCart }} in booking</span>
                <button
                  type="button"
                  @click="setQuantity(inCart + 1)"
                >
                  +
                </button>
              </div>
              <button
                v-else
                type="button"
                class="tile__action tile__add"
                @click="add()"
              >
                Rent
              </button>
            </div>
          </article>
        </RequiplyProduct>
      </div>
    </section>

    <!-- The widgets on a page: out of the box, themed from page CSS, or with the cart or picker open. -->
    <section
      v-else
      class="stage"
      :class="{ themed: shot === 'themed' }"
    >
      <RequiplyDatePicker class="stage__dates" />
      <div class="grid4">
        <RequiplyProductCard
          v-for="slug in four"
          :key="slug"
          :item="slug"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const shot = computed(() => String(route.query.shot ?? 'widgets'))
const four = ['blackmagic-studio-camera-4k-plus', 'atem-mini-pro', 'rode-nt1-a', 'epson-eb-fh06-6']

// The floating cart and its closed drawer belong only in the cart scene.
useHead({
  style: () => (shot.value === 'cart' || shot.value === 'banner' ? [] : [{ key: 'showcase-no-cart', textContent: '[data-requiply="cart"] { display: none !important; }' }]),
})

// Every scene starts from the same state: an empty cart and the same rental period.
const embed = useRequiplyEmbed()
onMounted(async () => {
  const runtime = await embed.whenReady()
  embed.clear()
  embed.setDates('2026-12-15T10:00:00', '2026-12-17T10:00:00')
  if (shot.value === 'dates') return embed.openDatePicker()
  // One product in the booking without opening the cart: the banner shows the pill with a count.
  const inBooking = shot.value === 'headless' || shot.value === 'banner' ? 'atem-mini-pro' : null
  if (inBooking) {
    await runtime.loadBySlugs([inBooking])
    const product = runtime.item(inBooking)
    if (product) embed.setQuantity(product.id, 1)
    return
  }
  if (shot.value === 'cart') {
    await embed.addToCart('blackmagic-studio-camera-4k-plus', 2)
    await embed.addToCart('rode-nt1-a', 1)
    embed.openCart()
  }
})
</script>

<style scoped>
.shot { background: #fff; min-height: 100vh; font-family: Inter, system-ui, sans-serif; color: #1d1d1b; }
.stage { padding: 40px; }
.stage__dates { max-width: 560px; margin-bottom: 20px; }
.grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }

.banner { display: grid; grid-template-columns: 1fr 1.05fr; gap: 56px; align-items: center; height: 640px; padding: 0 64px 72px; box-sizing: border-box; }
.banner__logo { height: 44px; display: block; }
.banner__for { display: flex; align-items: center; gap: 8px; margin: 14px 0 28px; font-size: 20px; font-weight: 600; color: #1d1d1b; letter-spacing: .01em; }
.banner__for img { width: 28px; height: 28px; }
.banner h1 { margin: 0 0 16px; font-size: 44px; line-height: 1.08; letter-spacing: -.02em; font-weight: 800; }
.banner__lead { margin: 0 0 28px; font-size: 18px; line-height: 1.5; color: #52606d; max-width: 460px; }
.banner__cmd { display: inline-block; padding: 12px 16px; border-radius: 12px; background: #f4f6f8; border: 1px solid #e4e7eb; font: 500 15px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: #1d1d1b; }
.banner__ui { display: flex; flex-direction: column; gap: 16px; padding: 24px; border-radius: 20px; background: #f7f8fa; border: 1px solid #eef0f3; }
.banner__cards { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

/* Theme tokens and parts, set from page CSS like any site would. */
.themed { --rq-primary: #016e88; --rq-font: Inter, system-ui, sans-serif; --rq-radius-card: 4px; --rq-radius-control: 2px; --rq-radius-image: 2px; --rq-border: #e4e7eb; --rq-control-height: 44px; --rq-range: #016e88; --rq-range-soft: rgba(1, 110, 136, .14); }
.themed .requiply-card::part(card) { box-shadow: 0 1px 2px rgba(16, 24, 40, .06); }
.themed .requiply-card::part(btn) { text-transform: uppercase; letter-spacing: .06em; font-size: 12px; }
.themed .requiply-card::part(card__name) { font-size: 14px; letter-spacing: -.01em; }

.tile { box-sizing: border-box; height: 100%; display: flex; flex-direction: column; gap: 8px; padding: 16px; border-radius: 18px; background: #0f172a; color: #f8fafc; }
.tile__img { aspect-ratio: 4 / 3; overflow: hidden; border-radius: 12px; background: #fff; }
.tile__img img { display: block; width: 100%; height: 100%; object-fit: contain; }
.tile__cat { margin: 6px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: .1em; color: #94a3b8; }
.tile__name { margin: 0; font-size: 16px; line-height: 1.3; height: calc(2 * 1.3em); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.tile__foot { margin-top: auto; display: flex; flex-direction: column; gap: 6px; }
.tile__price { margin: 0; font-size: 22px; font-weight: 800; }
.tile__price small { font-size: 13px; font-weight: 500; color: #94a3b8; }
.tile__status { margin: 0; font-size: 13px; color: #5eead4; min-height: 1.4em; }
.tile__action { box-sizing: border-box; height: 44px; width: 100%; border-radius: 999px; font: 600 14px Inter, sans-serif; }
.tile__add { border: 0; background: #5eead4; color: #0f172a; cursor: pointer; }
.tile__qty { display: grid; grid-template-columns: 44px 1fr 44px; align-items: center; text-align: center; border: 1px solid #334155; }
.tile__qty button { height: 100%; border: 0; background: none; color: #f8fafc; font-size: 18px; cursor: pointer; }
</style>
