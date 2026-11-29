// REQUIPLY_PLAYGROUND_THEME=off shows the widgets as they come out of the box (the README
// screenshots of /showcase use it); otherwise the demo theme below applies.
const demoTheme = process.env.REQUIPLY_PLAYGROUND_THEME !== 'off'

export default defineNuxtConfig({
  modules: ['@requiply/nuxt'],
  // Off in screenshot mode: its floating button would show in the README images.
  devtools: { enabled: demoTheme },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap' },
      ],
    },
  },
  compatibilityDate: 'latest',
  // Local Requiply: API on :3001, portal on :3004. Keys come from playground/.env:
  // NUXT_PUBLIC_REQUIPLY_PUBLISHABLE_KEY=rq_pk_... and NUXT_REQUIPLY_SECRET_KEY=rq_sk_...
  requiply: {
    org: process.env.REQUIPLY_ORG || 'm-rental',
    apiUrl: process.env.REQUIPLY_API_URL || 'http://localhost:3001',
    portalUrl: process.env.REQUIPLY_PORTAL_URL || 'http://localhost:3004',
    embed: {
      floatingCart: true,
      ...(demoTheme
        ? {
            // Design tokens for every widget, the cart and the date picker included.
            theme: {
              primary: '#1f6f5c',
              font: 'Georgia, "Times New Roman", serif',
              radiusControl: '4px',
              radiusCard: '6px',
              controlHeight: '46px',
              range: '#1f6f5c',
              rangeSoft: 'rgba(31, 111, 92, .18)',
            },
            // Own wording, per language.
            messages: {
              en: { add: 'Rent it' },
              uk: { add: 'Орендувати' },
            },
            // CSS inside every widget.
            css: '.rq-btn { letter-spacing: .04em; text-transform: uppercase; font-size: 13px; }',
          }
        : {}),
    },
  },
})
