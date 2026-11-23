---
name: nuxtui-core-installation
description: Install and configure Nuxt UI in Nuxt or plain Vue (Vite), and understand every module option.
---

# Installation & Configuration

## Nuxt

```bash
pnpm add @nuxt/ui tailwindcss
```

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css']
})
```

```css [app/assets/css/main.css]
@import "tailwindcss";
@import "@nuxt/ui";
```

```vue [app.vue]
<template>
  <UApp>
    <NuxtPage />
  </UApp>
</template>
```

`@nuxt/ui` auto-registers `@nuxt/icon`, `@nuxt/fonts` and `@nuxtjs/color-mode` — do **not** add them to `modules`, configure them via the `icon`, `fonts`, `colorMode` keys instead. Components, composables and the `ui` theme are auto-imported.

With Nuxt Layers, `@source` directives are generated per layer automatically so Tailwind scans layer files.

## Vue (Vite)

```ts [vite.config.ts]
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

export default defineConfig({
  plugins: [
    vue(),
    ui() // ui({ router: 'inertia' }) for Inertia
  ]
})
```

```ts [src/main.ts]
import './assets/css/main.css'
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

const app = createApp(App)
app.use(createRouter({ routes: [], history: createWebHistory() }))
app.use(ui)
app.mount('#app')
```

```css [src/assets/css/main.css]
@import "tailwindcss";
@import "@nuxt/ui";
```

```vue [src/App.vue]
<template>
  <UApp><RouterView /></UApp>
</template>
```

- Add `class="isolate"` on the root `<div id="app">` (required for correct overlay stacking).
- Without Nuxt there is no `app.config.ts`: pass config through `ui({ ui: {...}, theme: {...} })`.
- `router: false` renders links as `<a>`; `router: 'inertia'` uses Inertia's `<Link>`; a custom `router` function can be passed to `app.use(ui, { router })`.

## Options

| Nuxt (`nuxt.config.ts`) | Vue (`ui({ ... })`) | Default | Purpose |
|---|---|---|---|
| `ui.prefix` | `prefix` | `'U'` | Component prefix (`Nuxt` → `<NuxtButton>`) |
| `ui.fonts` | — | `true` | Toggle `@nuxt/fonts` |
| `ui.colorMode` | — | `true` | Toggle `@nuxtjs/color-mode` |
| `ui.theme.colors` | `theme.colors` | primary/secondary/success/info/warning/error | Semantic color aliases exposed to `color` props |
| `ui.theme.transitions` | `theme.transitions` | `true` | Toggle component transitions |
| `ui.theme.unstyled` | `theme.unstyled` | `false` | Strip all default classes, keep structure only |
| `ui.theme.defaultVariants` | `theme.defaultVariants` | `{ color: 'primary', size: 'md' }` | Global default `color`/`size` |
| `ui.theme.prefix` | `theme.prefix` | — | Tailwind utility prefix (e.g. `'tw'`) |
| `ui.prose` | `prose` | auto | Force-enable prose components |
| `ui.content` | — | `false` | Force content components without `@nuxt/content` |
| `ui.eslint` | — | `false` | Add `@nuxt/ui/eslint` Tailwind rules |
| `ui.experimental.componentDetection` | same | `false` | Only generate themes for used components (`true` or extra names) |
| — | `dts` | `true` | Emit auto-import declarations |
| — | `autoImport` | `{}` | Configure/disable composable auto-import |
| — | `components` | `{}` | Configure/disable component auto-import |
| — | `router` | `true` | Routing integration (`true` / `false` / `'inertia'`) |

Disabling auto-imports is fine — import from `@nuxt/ui/composables`, `@nuxt/ui/components/Button.vue`, `@nuxt/ui/components/prose/Code.vue`.

## Agent workflow tips

- Verify install by checking the CSS entry contains both `@import "tailwindcss"` and `@import "@nuxt/ui"`; a missing second import yields unstyled components with no error.
- Generated theme files (`.nuxt/ui/<component>.ts`) are the source of truth for slot names, variants and default classes — read them instead of guessing `ui` keys.
- Prefer editing `app.config.ts` (`ui.colors`, `ui.<component>`) over hand-written CSS for global changes; use `main.css` only for design tokens (`@theme`, `--ui-*`).

<!--
Source references:
- https://ui.nuxt.com/docs/getting-started/installation/nuxt
- https://ui.nuxt.com/docs/getting-started/installation/vue
-->
