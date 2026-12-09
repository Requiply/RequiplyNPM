import {
  addComponent,
  addImports,
  addPlugin,
  addServerImports,
  createResolver,
  defineNuxtModule,
  useLogger,
} from '@nuxt/kit'
import { defu } from 'defu'
import type { ModuleOptions, RequiplyEmbedOptions, RequiplyPrivateRuntimeConfig, RequiplyPublicRuntimeConfig } from './runtime/types'

export type * from './runtime/types'

const DEFAULT_API_URL = 'https://api.requiply.com'
const DEFAULT_PORTAL_URL = 'https://portal.requiply.com'

/** Component name → file in `runtime/app/components`: the widget placeholders and the headless `RequiplyProduct`. */
const COMPONENTS = [
  'RequiplyBookButton',
  'RequiplyProductCard',
  'RequiplyProductList',
  'RequiplyPriceTiers',
  'RequiplyBundle',
  'RequiplyDatePicker',
  'RequiplyCartButton',
  'RequiplyPortalButton',
  'RequiplyAccountLinks',
  'RequiplyCallButton',
  'RequiplyLocation',
  'RequiplyProduct',
] as const

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@requiply/nuxt',
    configKey: 'requiply',
    compatibility: {
      nuxt: '>=3.13.0',
    },
  },
  defaults: {
    org: '',
    publishableKey: '',
    secretKey: '',
    apiUrl: DEFAULT_API_URL,
    portalUrl: DEFAULT_PORTAL_URL,
    embed: true,
    components: true,
  },
  setup(options, nuxt) {
    const logger = useLogger('requiply')
    const resolver = createResolver(import.meta.url)

    if (options.publishableKey?.startsWith('rq_sk_')) {
      throw new Error('[requiply] `publishableKey` holds a secret key (rq_sk_...). Secret keys must stay on the server: set it as `secretKey` or NUXT_REQUIPLY_SECRET_KEY.')
    }

    const embed: false | RequiplyEmbedOptions = options.embed === false
      ? false
      : options.embed === true || options.embed === undefined ? {} : options.embed

    // Empty strings keep the keys in runtimeConfig, so NUXT_PUBLIC_REQUIPLY_* and
    // NUXT_REQUIPLY_SECRET_KEY can fill them at runtime.
    const publicConfig: RequiplyPublicRuntimeConfig = {
      org: options.org ?? '',
      publishableKey: options.publishableKey ?? '',
      apiUrl: options.apiUrl || DEFAULT_API_URL,
      portalUrl: options.portalUrl || DEFAULT_PORTAL_URL,
      embed,
    }
    const privateConfig: RequiplyPrivateRuntimeConfig = {
      secretKey: options.secretKey ?? '',
    }
    nuxt.options.runtimeConfig.public.requiply = defu(
      nuxt.options.runtimeConfig.public.requiply as Partial<RequiplyPublicRuntimeConfig> | undefined,
      publicConfig,
    )
    nuxt.options.runtimeConfig.requiply = defu(
      nuxt.options.runtimeConfig.requiply as Partial<RequiplyPrivateRuntimeConfig> | undefined,
      privateConfig,
    )

    if (!publicConfig.org && embed && !nuxt.options._prepare) {
      logger.info('Set `requiply.org` (or NUXT_PUBLIC_REQUIPLY_ORG) to your booking page code to load the booking widgets.')
    }

    addPlugin(resolver.resolve('./runtime/app/plugins/requiply'))

    addImports([
      { name: 'useRequiply', from: resolver.resolve('./runtime/app/composables/useRequiply') },
      { name: 'useRequiplyEmbed', from: resolver.resolve('./runtime/app/composables/useRequiplyEmbed') },
      { name: 'useRequiplyProduct', from: resolver.resolve('./runtime/app/composables/useRequiplyProduct') },
    ])

    // Nuxt picks the variant the host's server runtime can run: `nuxt/server` (Nuxt 4.6+,
    // Nuxt 5, Nitro v3, other builders) or Nitro 2 (`nitropack`).
    addServerImports([
      {
        name: 'useRequiplyServer',
        from: {
          nuxt: resolver.resolve('./runtime/server/utils/requiply'),
          nitro2: resolver.resolve('./runtime/server/utils/requiply.legacy'),
        },
      },
      { name: 'RequiplyError', from: '@requiply/api-sdk' },
    ])

    if (options.components !== false) {
      for (const name of COMPONENTS) {
        addComponent({ name, filePath: resolver.resolve(`./runtime/app/components/${name}`) })
      }
    }

    // `import { RequiplyError, type InventoryItem } from '#requiply'` in app and server code alike.
    nuxt.options.alias['#requiply'] = resolver.resolve('./runtime/requiply')
  },
})

declare module 'nuxt/schema' {
  interface PublicRuntimeConfig {
    requiply: RequiplyPublicRuntimeConfig
  }
  interface RuntimeConfig {
    requiply: RequiplyPrivateRuntimeConfig
  }
}
