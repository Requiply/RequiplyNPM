# Listing @requiply/nuxt on nuxt.com/modules

Not part of the npm package (`files` only ships `dist`). Keep this folder for the listing PR and later updates.

## Before the PR

1. Deploy the Requiply API changes the SDK and module rely on: `slug` on `GET /inventory/list`, `GET /inventory/groups/{id}` and `POST /availability/items`, and the `slugs` filter on `GET /inventory/list`.
2. Commit and push RequiplyNPM (public repo `Requiply/RequiplyNPM`).
3. Publish in this order, from the repository root, in a terminal (npm 2FA needs the browser):
   - `npm publish -w @requiply/api-sdk --access public` (0.4.0)
   - `npm publish -w @requiply/nuxt --access public` (0.1.0; `prepack` builds it)
4. Smoke test from npm in a fresh app: `npx nuxi@latest init rq-test`, then `npx nuxt module add @requiply/nuxt`, set `requiply.org`, add `<RequiplyBookButton item="...">` and check it renders against production.

## The PR to nuxt/modules

The listing is one yml file plus an icon; no issue is needed first.

1. Fork and clone https://github.com/nuxt/modules, then `pnpm install`.
2. `pnpm sync requiply Requiply/RequiplyNPM#main/packages/nuxt` creates `modules/requiply.yml` from `package.json` (description, npm, maintainers).
3. Compare it with `requiply.yml` here and set `category: Ecommerce & Payments` (allowed values are in `lib/categories.ts`; `Widgets & Embeds` is the other fit), `type: 3rd-party`, `icon: requiply.svg`, `learn_more`.
4. Copy `requiply.svg` into the fork's `icons/`.
5. Open the PR. Title: `feat: add requiply`. In the description say what the module adds beyond loading a script (Nuxt Scripts is the suggested home for pure script loaders): typed composables for the API on the client and the server, the secret key kept server-side, SSR components with fallback content and a reactive cart.

Conventions the Nuxt docs ask for, already met: `meta.configKey` and `meta.compatibility`, prefixed exports (`Requiply*` components, `useRequiply*` composables), ESM, a playground, tests with `@nuxt/test-utils`, a README that says why, how and what. Vendor-scoped names (`@requiply/nuxt`) are listed like `@storyblok/nuxt` and `@sentry/nuxt`.

Optional later: a StackBlitz demo link in the README (https://nuxt.new/s/v4 with the module added), and moving docs to the Requiply knowledge base.
