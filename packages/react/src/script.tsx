import { embedScriptAttributes, embedScriptUrl, themeCss, type RequiplyConfig, type RequiplyEmbedOptions } from '@requiply/embed'

export interface RequiplyScriptProps extends RequiplyConfig {
  embed?: RequiplyEmbedOptions
}

/**
 * The widget runtime's script tag (and the theme), for server-rendered pages: put it in the
 * `<head>` of a Next.js root layout so the widgets start loading before React hydrates.
 * Optional: `<RequiplyProvider>` adds the script itself when it is missing. Pass the same
 * options to both.
 *
 * @example
 * <head><RequiplyScript org="my-rental" embed={embed} /></head>
 */
export function RequiplyScript({ org, apiUrl, portalUrl, embed = {} }: RequiplyScriptProps) {
  const config = { org, apiUrl, portalUrl }
  const css = themeCss(embed.theme)
  return (
    <>
      <script src={embedScriptUrl(config, embed)} defer data-requiply-embed="" {...embedScriptAttributes(config, embed)} />
      {css ? <style data-requiply-theme="" dangerouslySetInnerHTML={{ __html: css }} /> : null}
    </>
  )
}
