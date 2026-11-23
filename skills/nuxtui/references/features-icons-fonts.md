---
name: nuxtui-features-icons-fonts
description: Icons via Nuxt Icon/Iconify and fonts via Nuxt Fonts in Nuxt UI.
---

# Icons & Fonts

## Icons

`@nuxt/icon` is registered automatically. Any Iconify name works: `i-{collection}-{name}` — `i-lucide-check`, `i-simple-icons-github`, `i-heroicons-fire`, `i-vscode-icons-file-type-vue`. Browse at [icones.js.org](https://icones.js.org).

```vue
<UIcon name="i-lucide-lightbulb" class="size-5 text-primary" />
<UButton icon="i-lucide-plus" trailing-icon="i-lucide-chevron-right" />
```

Most components expose `icon` / `trailing-icon` / `leading-icon` props; `items` arrays accept `icon` per item.

### Install collections locally

```bash
pnpm add @iconify-json/lucide @iconify-json/simple-icons
```

Local data is faster and reliable on SSR/serverless. Nuxt UI's own icons (`lucide` by default) and icons set in `app.config.ts` are embedded in the client bundle at build time.

### Bundling other icons

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  icon: {
    clientBundle: {
      icons: ['lucide:heart', 'simple-icons:github'],
      // or scan sources (literal strings only; .ts/.js need globInclude)
      scan: { globInclude: ['**/*.{vue,ts,md,yml}'] }
    }
  }
})
```

Dynamically built names (`i-lucide-${x}`) and names read from an API cannot be bundled; they load on demand from `/api/_nuxt_icon` or the Iconify API.

### Custom local collection

```ts
icon: {
  customCollections: [{ prefix: 'custom', dir: './app/assets/icons' }]
}
```

Then `i-custom-add` maps to `assets/icons/add.svg`.

### Default icons

Component-internal icons (chevrons, check, close, loading…) are configurable:

```ts [app/app.config.ts]
export default defineAppConfig({
  ui: {
    icons: { loading: 'i-lucide-loader-circle', chevronDown: 'i-lucide-chevron-down' }
  }
})
```

## Fonts

`@nuxt/fonts` is registered automatically — declare the font in CSS and it is downloaded, self-hosted and optimized:

```css [app/assets/css/main.css]
@theme {
  --font-sans: 'Public Sans', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}
```

Nuxt UI ships sensible `--font-sans` / `--font-mono` defaults via Tailwind; override the token instead of adding font-family classes per element. Disable with `ui: { fonts: false }` in `nuxt.config.ts` (Nuxt only).

<!--
Source references:
- https://ui.nuxt.com/docs/getting-started/integrations/icons/nuxt
- https://ui.nuxt.com/docs/getting-started/integrations/fonts
-->
