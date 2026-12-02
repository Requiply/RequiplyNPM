import RequiplyModule from '../../../src/module'

// Nitro v3, opted in by listing `nitro` in this fixture's package.json (Nuxt 4.7+), as on
// Nuxt 5: the module's `nuxt/server` variant of useRequiplyServer() is the one that resolves.
export default defineNuxtConfig({
  modules: [RequiplyModule],
  requiply: {
    org: 'demo-rental',
    publishableKey: 'rq_pk_fixture_publishable',
    secretKey: 'rq_sk_fixture_portable_secret',
    apiUrl: 'https://api.example.test',
  },
})
