<template>
  <div class="site">
    <header
      v-if="!isShowcase"
      class="site-header"
    >
      <NuxtLink
        to="/"
        class="logo"
      >
        Rental demo
      </NuxtLink>
      <nav>
        <NuxtLink to="/">
          Home
        </NuxtLink>
        <NuxtLink to="/catalog">
          Catalog
        </NuxtLink>
        <NuxtLink to="/custom">
          Custom UI
        </NuxtLink>
        <NuxtLink to="/owner">
          Owner
        </NuxtLink>
      </nav>
      <div class="header-actions">
        <RequiplyAccountLinks hide-register />
        <button
          class="cart-badge"
          type="button"
          :disabled="!ready"
          @click="openCart"
        >
          Cart <span data-testid="cart-count">{{ count }}</span>
        </button>
      </div>
    </header>
    <main :class="{ 'main--bare': isShowcase }">
      <NuxtPage />
    </main>
  </div>
</template>

<script setup lang="ts">
const { ready, count, openCart } = useRequiplyEmbed()
// /showcase renders the README images: no demo header around them.
const isShowcase = computed(() => useRoute().path.startsWith('/showcase'))
</script>

<style>
body { margin: 0; font-family: system-ui, sans-serif; color: #1f2933; background: #f7f8fa; }
.site-header { display: flex; align-items: center; gap: 24px; padding: 12px 24px; background: #fff; border-bottom: 1px solid #e4e7eb; }
.logo { font-weight: 700; color: inherit; text-decoration: none; }
nav { display: flex; gap: 16px; }
nav a { color: #52606d; text-decoration: none; }
nav a.router-link-active { color: #1f2933; font-weight: 600; }
.header-actions { margin-left: auto; display: flex; align-items: center; gap: 16px; }
.cart-badge { border: 1px solid #cbd2d9; background: #fff; border-radius: 999px; padding: 6px 14px; cursor: pointer; }
.cart-badge span { display: inline-block; min-width: 18px; margin-left: 4px; padding: 0 6px; border-radius: 999px; background: #1f2933; color: #fff; font-size: 12px; }
main { max-width: 1100px; margin: 0 auto; padding: 24px; }
main.main--bare { max-width: none; padding: 0; }
h1 { margin: 0 0 8px; }
</style>
