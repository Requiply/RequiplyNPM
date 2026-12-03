'use client'

import { RequiplyClient } from '@requiply/api-sdk'
import {
  createCatalogLoader, embedScriptAttributes, embedScriptUrl, isSecretKeyLike, resolveConfig, themeCss,
  type CatalogLoader, type RequiplyConfig, type RequiplyEmbedOptions,
} from '@requiply/embed'
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'

export interface RequiplyProviderProps extends RequiplyConfig {
  /**
   * Publishable API key (`rq_pk_...`) for `useRequiply()`. Safe in the browser. Never pass a
   * secret key (`rq_sk_...`) here: the provider refuses to render with one.
   */
  publishableKey?: string
  /**
   * Booking widget options: theme tokens, own texts, CSS, floating cart, call buttons and
   * more. `false` loads no widgets, for a site that only uses the API and headless hooks.
   */
  embed?: false | RequiplyEmbedOptions
  children?: ReactNode
}

export interface RequiplyContextValue {
  config: Required<RequiplyConfig>
  publishableKey?: string
  embed: false | RequiplyEmbedOptions
  catalog: CatalogLoader
  client: () => RequiplyClient
}

const RequiplyContext = createContext<RequiplyContextValue | null>(null)

/** The provider's settings; throws outside `<RequiplyProvider>`. */
export function useRequiplyContext(): RequiplyContextValue {
  const context = useContext(RequiplyContext)
  if (!context) throw new Error('[requiply] Wrap your app in <RequiplyProvider org="your-org">.')
  return context
}

/**
 * Adds the widget runtime's script once per page, unless it is already there (from
 * `<RequiplyScript>` in a server-rendered layout, or an earlier provider).
 */
export function ensureEmbedScript(config: RequiplyConfig, embed: RequiplyEmbedOptions = {}): void {
  if (typeof document === 'undefined') return
  const src = embedScriptUrl(config, embed)
  const existing = document.querySelector('script[data-requiply-embed]')
    ?? Array.from(document.scripts).find(script => script.src === src)
  if (existing) return
  const script = document.createElement('script')
  script.src = src
  script.defer = true
  script.setAttribute('data-requiply-embed', '')
  for (const [name, value] of Object.entries(embedScriptAttributes(config, embed))) script.setAttribute(name, value)
  document.head.appendChild(script)
}

/**
 * Connects the app to a Requiply booking page: loads the booking widgets, applies the theme
 * and gives the hooks their settings. Put it once around the app (in Next.js, in the root
 * layout; it is a client component).
 *
 * @example
 * <RequiplyProvider org="my-rental" embed={{ theme: { primary: '#016e88' } }}>
 *   <App />
 * </RequiplyProvider>
 */
export function RequiplyProvider({ org, apiUrl, portalUrl, publishableKey, embed = {}, children }: RequiplyProviderProps) {
  if (isSecretKeyLike(publishableKey)) {
    throw new Error('[requiply] <RequiplyProvider publishableKey> holds a secret key (rq_sk_...). Use a publishable key (rq_pk_...) and keep secret keys on the server.')
  }
  const embedKey = JSON.stringify(embed)
  const value = useMemo<RequiplyContextValue>(() => {
    const config = resolveConfig({ org, apiUrl, portalUrl })
    let client: RequiplyClient | undefined
    return {
      config,
      publishableKey,
      embed,
      catalog: createCatalogLoader(config),
      client: () => {
        if (!publishableKey) {
          throw new Error('[requiply] useRequiply() needs <RequiplyProvider publishableKey="rq_pk_...">. Create one in Requiply under Settings > API keys.')
        }
        client ??= new RequiplyClient({ apiKey: publishableKey, baseUrl: config.apiUrl })
        return client
      },
    }
    // embedKey stands for the embed options object, which callers often create inline.
  }, [org, apiUrl, portalUrl, publishableKey, embedKey])

  useEffect(() => {
    if (value.embed !== false && value.config.org) ensureEmbedScript(value.config, value.embed)
  }, [value])

  const css = value.embed === false ? null : themeCss(value.embed.theme)
  return (
    <RequiplyContext.Provider value={value}>
      {css ? <style data-requiply-theme="" dangerouslySetInnerHTML={{ __html: css }} /> : null}
      {children}
    </RequiplyContext.Provider>
  )
}
