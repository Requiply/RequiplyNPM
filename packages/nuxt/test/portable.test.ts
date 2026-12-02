import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { setup, $fetch } from '@nuxt/test-utils/e2e'

// The `nuxt/server` variant, on Nitro v3 (the Nuxt 5 default).
describe('@requiply/nuxt on Nitro v3', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('./fixtures/portable', import.meta.url)),
  })

  it('gives server routes the secret-key client through nuxt/server', async () => {
    expect(await $fetch('/api/requiply-check')).toEqual({ reports: true, sameClient: true })
  })

  it('renders the widgets and keeps the secret key out of the page', async () => {
    const html = await $fetch<string>('/')
    expect(html).toContain('<div class="requiply-button" data-item="festival-tent"></div>')
    expect(html).toContain('data-org="demo-rental"')
    expect(html).not.toContain('rq_sk_fixture_portable_secret')
  })
})
