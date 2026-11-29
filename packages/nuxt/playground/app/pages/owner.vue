<template>
  <section>
    <h1>Owner dashboard</h1>
    <p>Read on the server with the secret key; the browser only gets these numbers.</p>
    <p v-if="error">
      {{ error.statusMessage || error.message }}
    </p>
    <dl
      v-else-if="data"
      class="stats"
    >
      <div>
        <dt>Revenue, last 30 days</dt>
        <dd>{{ data.totalRevenue }} {{ data.currency }}</dd>
      </div>
      <div>
        <dt>Bookings</dt>
        <dd>{{ data.bookingCount }}</dd>
      </div>
    </dl>
  </section>
</template>

<script setup lang="ts">
const { data, error } = await useFetch('/api/owner-summary')
</script>

<style scoped>
.stats { display: flex; gap: 16px; }
.stats div { background: #fff; border: 1px solid #e4e7eb; border-radius: 12px; padding: 16px 20px; }
dt { color: #52606d; font-size: 14px; }
dd { margin: 4px 0 0; font-size: 24px; font-weight: 700; }
</style>
