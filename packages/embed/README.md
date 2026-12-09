# @requiply/embed

The framework-agnostic core of the [Requiply](https://requiply.com) booking widgets, shared by [`@requiply/react`](https://www.npmjs.com/package/@requiply/react) and [`@requiply/nuxt`](https://www.npmjs.com/package/@requiply/nuxt). Use one of those in an app; use this package to build an integration for another framework.

- `embedScriptUrl()`, `embedScriptAttributes()`: the widget runtime's script tag and its `data-*` options.
- `themeCss()`: theme tokens as `--rq-*` variables.
- The `location` option (`data-location`) and the `location` placeholder (`.requiply-location`): the pickup location choice of a business with several pickup locations.
- `PLACEHOLDERS`, `placeholderAttributes()`: the element and attributes of each widget.
- `subscribeEmbed()`, `getEmbedSnapshot()`, `getServerEmbedSnapshot()`: the widgets' cart and readiness as an external store (React's `useSyncExternalStore` takes them as they are).
- `addToCart()`, `productLiveState()`, `whenEmbedReady()`, `embedRuntime()`: cart actions and live product values.
- `fetchProducts()`, `createCatalogLoader()`: products from the public catalog, server-side or batched in the browser, no API key needed.

MIT licensed.
