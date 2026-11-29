import { defineNuxtPlugin, useHead, useRuntimeConfig, useState } from '#app'
import type { RequiplyCart } from '../../types'
import { cartSnapshot, embedRuntime, embedScriptAttributes, embedScriptUrl, emptyCart, themeCss, type EmbedRuntime } from '../embed'

export default defineNuxtPlugin({
  name: 'requiply',
  setup(nuxtApp) {
    const config = useRuntimeConfig().public.requiply

    // An env variable can put a secret key where the build-time check never saw it; the public
    // runtime config is printed into every page, so stop before rendering one.
    if (config.publishableKey?.startsWith('rq_sk_')) {
      throw new Error('[requiply] NUXT_PUBLIC_REQUIPLY_PUBLISHABLE_KEY holds a secret key (rq_sk_...). Use a publishable key (rq_pk_...) and keep the secret one in NUXT_REQUIPLY_SECRET_KEY.')
    }

    const ready = useState<boolean>('requiply:embed-ready', () => false)
    const cart = useState<RequiplyCart>('requiply:embed-cart', emptyCart)
    // Bumped on every runtime change (cart, dates, products loaded), for state read from the runtime.
    const version = useState<number>('requiply:embed-version', () => 0)

    if (!config.embed || !config.org) return

    const theme = themeCss(config.embed.theme)
    useHead({
      style: theme ? [{ key: 'requiply-theme', textContent: theme }] : [],
      script: [{
        key: 'requiply-embed',
        src: embedScriptUrl(config, config.embed),
        defer: true,
        ...embedScriptAttributes(config, config.embed),
      }],
    })

    if (import.meta.server) return

    const attach = (runtime: EmbedRuntime) => {
      if (ready.value) return
      const sync = () => {
        cart.value = cartSnapshot(runtime)
        version.value++
      }
      sync()
      runtime.subscribe(sync)
      ready.value = true
    }

    // The runtime often boots before hydration (its script is deferred in the HTML) with a
    // cart restored from localStorage; the state the server rendered (empty, not ready) has to
    // hold until hydration is done, so the sync starts right after it.
    const onReady = () => {
      const runtime = embedRuntime()
      if (runtime) attach(runtime)
    }
    const afterHydration = () => {
      if (nuxtApp.isHydrating) nuxtApp.hooks.hookOnce('app:suspense:resolve', onReady)
      else onReady()
    }
    document.addEventListener('requiply:ready', afterHydration, { once: true })
    afterHydration()
  },
})
