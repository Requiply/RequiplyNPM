import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { setup, $fetch } from '@nuxt/test-utils/e2e'

describe('@requiply/nuxt', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('./fixtures/basic', import.meta.url)),
    port: 3019,
  })

  it('loads the widget runtime from the portal with the configured options', async () => {
    const html = await $fetch<string>('/')
    const script = html.match(/<script[^>]*requiply-embed\.js[^>]*>/)?.[0] ?? ''
    expect(script).toContain('src="https://portal.example.test/embed/v1/requiply-embed.js"')
    expect(script).toContain('defer')
    expect(script).toContain('data-org="demo-rental"')
    expect(script).toContain('data-portal="https://portal.example.test"')
    expect(script).toContain('data-api="http://127.0.0.1:3019"')
    expect(script).toContain('data-color="#0a7c59"')
    expect(script).toContain('data-cart="false"')
    expect(script).toContain('data-call="icon"')
    expect(script).toContain('data-phones="[{&quot;number&quot;:&quot;+380441234567&quot;,&quot;label&quot;:&quot;Office&quot;}]"')
    expect(script).not.toContain('data-locale')
    expect(script).toContain('data-messages="{&quot;add&quot;:&quot;Rent&quot;,&quot;uk&quot;:{&quot;add&quot;:&quot;Орендувати&quot;}}"')
    expect(script).toContain('data-css=".rq-btn { text-transform: uppercase; }"')
  })

  it('writes the theme tokens to :root', async () => {
    const html = await $fetch<string>('/')
    expect(html).toContain(':root { --rq-primary: #0a7c59; --rq-surface: #fafaf7; --rq-control-height: 48px; --rq-evil: x; }')
  })

  it('server-renders a headless product from the catalog, live values waiting for the widgets', async () => {
    const html = await $fetch<string>('/')
    expect(html).toMatch(/<p id="headless">\s*Festival tent \/ 500 \/ ready:false \/ price:none \/ in cart:0\s*<\/p>/)
    expect(html).toMatch(/<p id="headless-missing">\s*none\s*<\/p>/)
  })

  it('reads every headless product of a page in one catalog request', async () => {
    await $fetch('/api/catalog-calls')
    await $fetch<string>('/')
    expect(await $fetch('/api/catalog-calls')).toEqual([{ slugs: 'festival-tent,no-such-product', ids: '' }])
  })

  it('renders one placeholder per component with its options and the fallback inside', async () => {
    const html = await $fetch<string>('/')
    expect(html).toMatch(/<div class="requiply-button" data-item="festival-tent"><a href="https:\/\/portal\.example\.test\/demo-rental">Festival tent from 500 \/ day<\/a><\/div>/)
    expect(html).toContain('<div class="requiply-card" data-item="dance-floor"></div>')
    expect(html).toContain('<div class="requiply-list" data-category="cat-1" data-limit="6" data-show-search="true" data-kind="all"></div>')
    expect(html).toContain('<span class="requiply-cart-button" data-label="Booking"></span>')
    expect(html).toContain('<span class="requiply-portal-button" data-style="ghost"></span>')
    expect(html).toContain('<span class="requiply-account-links" data-hide-register="true"></span>')
    expect(html).toContain('<span class="requiply-call-button" data-style="icon"></span>')
    expect(html).toContain('<div class="requiply-datepicker"></div>')
    expect(html).toContain('<div class="requiply-tiers" data-item="festival-tent"></div>')
    expect(html).toContain('<div class="requiply-bundle" data-bundle="b-1"></div>')
  })

  it('server-renders an empty cart and the publishable client', async () => {
    const html = await $fetch<string>('/')
    expect(html).toMatch(/<p id="cart-count">\s*0\s*<\/p>/)
    expect(html).toMatch(/<p id="client-base">\s*true\s*<\/p>/)
  })

  it('keeps the secret key out of the page and gives it to server routes', async () => {
    const html = await $fetch<string>('/')
    expect(html).not.toContain('rq_sk_fixture_secret_never_in_html')
    expect(html).toContain('rq_pk_fixture_publishable')
    expect(await $fetch('/api/requiply-check')).toEqual({ reports: true, sameClient: true })
  })
})
