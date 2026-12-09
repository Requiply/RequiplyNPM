import type { RequiplyConfig, RequiplyEmbedOptions, RequiplyTheme } from './types.js'

export const DEFAULT_API_URL = 'https://api.requiply.com'
export const DEFAULT_PORTAL_URL = 'https://portal.requiply.com'

/** The config with its addresses filled in and trailing slashes removed. */
export function resolveConfig(config: RequiplyConfig): Required<RequiplyConfig> {
  return {
    org: config.org,
    apiUrl: (config.apiUrl || DEFAULT_API_URL).replace(/\/+$/, ''),
    portalUrl: (config.portalUrl || DEFAULT_PORTAL_URL).replace(/\/+$/, ''),
  }
}

/** The script URL of the widget runtime. */
export function embedScriptUrl(config: RequiplyConfig, embed: RequiplyEmbedOptions = {}): string {
  return embed.scriptUrl || `${resolveConfig(config).portalUrl}/embed/v1/requiply-embed.js`
}

/**
 * The `data-*` attributes the widget runtime reads from its script tag. Only options that
 * were set are written, so the organization's own settings apply to the rest. Framework
 * packages get a calendar on the cart ("your booking" is a period) and a plus on "Add to
 * booking"; the runtime's own default is a cart on both.
 */
export function embedScriptAttributes(config: RequiplyConfig, embed: RequiplyEmbedOptions = {}): Record<string, string> {
  const { org, apiUrl, portalUrl } = resolveConfig(config)
  const attrs: Record<string, string | undefined> = {
    'data-org': org,
    'data-portal': portalUrl,
    'data-api': apiUrl,
    'data-locale': embed.locale,
    'data-color': embed.color,
    'data-corners': embed.corners,
    'data-return-url': embed.returnUrl,
    'data-site-url': embed.siteUrl,
    'data-cart': embed.floatingCart === undefined ? undefined : String(embed.floatingCart),
    'data-cart-position': embed.cartPosition,
    'data-currency-display': embed.currencyDisplay,
    'data-start-from': embed.startFrom,
    'data-location': embed.location?.trim() || undefined,
    'data-phones': embed.phones?.length ? JSON.stringify(embed.phones) : undefined,
    'data-call': embed.callButton,
    'data-call-float': embed.callFloating,
    'data-call-note': embed.callNote,
    'data-call-hours': embed.callHours === undefined ? undefined : String(embed.callHours),
    'data-cart-icon': embed.cartIcon ?? 'calendar',
    'data-button-icon': embed.buttonIcon ?? 'plus',
    'data-icon-style': embed.iconStyle,
    'data-messages': embed.messages && Object.keys(embed.messages).length ? JSON.stringify(embed.messages) : undefined,
    'data-css': embed.css?.trim() || undefined,
  }
  return Object.fromEntries(Object.entries(attrs).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''))
}

/**
 * The theme as a `:root` rule of `--rq-*` variables, or null without tokens. Values are
 * written as given; characters that could end the rule are dropped.
 */
export function themeCss(theme: RequiplyTheme | undefined): string | null {
  const declarations = Object.entries(theme ?? {})
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim() !== '')
    .map(([token, value]) => `--rq-${token.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`).replace(/[^a-z0-9-]/g, '')}: ${value.replace(/[;{}<>]/g, '').trim()};`)
  return declarations.length ? `:root { ${declarations.join(' ')} }` : null
}

/** Whether a key is a secret one (`rq_sk_`), which must never reach a browser. */
export function isSecretKeyLike(key: string | undefined | null): boolean {
  return typeof key === 'string' && key.startsWith('rq_sk_')
}
