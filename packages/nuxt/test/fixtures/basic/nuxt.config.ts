import RequiplyModule from '../../../src/module'

export default defineNuxtConfig({
  modules: [RequiplyModule],
  requiply: {
    org: 'demo-rental',
    publishableKey: 'rq_pk_fixture_publishable',
    secretKey: 'rq_sk_fixture_secret_never_in_html',
    // The fixture's own server (see test/basic.test.ts port), which fakes the portal catalog.
    apiUrl: 'http://127.0.0.1:3019',
    portalUrl: 'https://portal.example.test/',
    embed: {
      color: '#0a7c59',
      floatingCart: false,
      phones: [{ number: '+380441234567', label: 'Office' }],
      callButton: 'icon',
      theme: { 'primary': '#0a7c59', 'surface': '#fafaf7', 'controlHeight': '48px', 'evil;}': 'x' },
      messages: { add: 'Rent', uk: { add: 'Орендувати' } },
      css: '.rq-btn { text-transform: uppercase; }',
    },
  },
})
