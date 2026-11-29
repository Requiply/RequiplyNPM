<template>
  <main>
    <RequiplyBookButton item="festival-tent">
      <a href="https://portal.example.test/demo-rental">Festival tent from 500 / day</a>
    </RequiplyBookButton>
    <RequiplyProductCard item="dance-floor" />
    <RequiplyProductList
      category="cat-1"
      :limit="6"
      show-search
      kind="all"
    />
    <RequiplyCartButton label="Booking" />
    <RequiplyPortalButton ghost />
    <RequiplyAccountLinks hide-register />
    <RequiplyCallButton icon-only />
    <RequiplyDatePicker />
    <RequiplyPriceTiers item="festival-tent" />
    <RequiplyBundle bundle="b-1" />
    <RequiplyProduct
      v-slot="{ product, ready, price, inCart }"
      item="festival-tent"
    >
      <p id="headless">
        {{ product?.name }} / {{ product?.price }} / ready:{{ ready }} / price:{{ price ?? 'none' }} / in cart:{{ inCart }}
      </p>
    </RequiplyProduct>
    <RequiplyProduct
      v-slot="{ product }"
      item="no-such-product"
    >
      <p id="headless-missing">
        {{ product?.name ?? 'none' }}
      </p>
    </RequiplyProduct>
    <p id="cart-count">
      {{ count }}
    </p>
    <p id="client-base">
      {{ hasClient }}
    </p>
  </main>
</template>

<script setup lang="ts">
const { count } = useRequiplyEmbed()
const hasClient = typeof useRequiply().inventory.list === 'function'
</script>
