---
name: nuxtui-core-theming
description: Design tokens and semantic color utilities in Nuxt UI — @theme overrides, CSS variables, radius, dark mode.
---

# Theming & Design Tokens

Tailwind CSS v4 CSS-first config: tokens live in `main.css`, not `tailwind.config.js`.

```css [app/assets/css/main.css]
@import "tailwindcss";
@import "@nuxt/ui";

@theme static {
  --font-sans: 'Public Sans', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
  --breakpoint-3xl: 1920px;

  /* override a default palette */
  --color-green-500: #00C16A;

  /* define a custom palette: all shades 50–950 required */
  --color-brand-50: #fef2f2;
  /* … 100..900 … */
  --color-brand-950: #450a0a;
}

:root { --ui-radius: 0.5rem; }
```

Use `@theme static` when overriding/adding colors used via `ui.colors` config — `static` forces Tailwind to emit the variables instead of tree-shaking unused ones.

## Semantic colors

| Alias | Default | Use for |
|---|---|---|
| `primary` | green | main CTAs, active nav, brand |
| `secondary` | blue | alternative actions |
| `success` | green | confirmations |
| `info` | blue | neutral notifications |
| `warning` | yellow | pending / attention |
| `error` | red | errors, destructive actions |
| `neutral` | slate | text, borders, backgrounds |

Assign them in config (runtime, no restart):

```ts [app/app.config.ts]
export default defineAppConfig({
  ui: {
    colors: { primary: 'blue', secondary: 'purple', neutral: 'zinc' }
  }
})
```

Colors must exist in the theme: a Tailwind palette name or a `@theme --color-*` entry. `black`/`white` are invalid here (no shades) — set `--ui-primary` directly instead.

Extra aliases (e.g. `tertiary`) must be registered in `ui.theme.colors` in `nuxt.config.ts` first, then assigned in `app.config.ts`, then usable as `color="tertiary"` and `text-tertiary`.

## CSS variable utilities

Every utility maps to a `--ui-*` variable that flips in `.dark`:

| Group | Utilities |
|---|---|
| Text | `text-dimmed`, `text-muted`, `text-toned`, `text-default`, `text-highlighted`, `text-inverted` |
| Background | `bg-default`, `bg-muted`, `bg-elevated`, `bg-accented`, `bg-inverted` |
| Border | `border-default`, `border-muted`, `border-accented`, `border-inverted` |
| Color | `text-primary`, `bg-success`, `border-error`, … one per semantic color |
| Chart | `--ui-chart-1` … `--ui-chart-6` (first follows `primary`) |

Semantic color utilities (`text-primary`, `bg-success`…) resolve to shade `500` in light and `400` in dark. Text/bg/border utilities map to neutral shades (`text` = neutral-700 light / neutral-200 dark). Retune per mode in CSS:

```css
:root {
  --ui-primary: var(--ui-color-primary-700);
  --ui-text: var(--ui-color-neutral-900);
  --ui-bg: var(--ui-color-neutral-50);
}
.dark {
  --ui-primary: var(--ui-color-primary-200);
  --ui-text: white;
  --ui-bg: var(--ui-color-neutral-950);
}
```

## Global sizes

| Variable | Controls |
|---|---|
| `--ui-radius` | base radius; `rounded-xs`…`rounded-3xl` are multiples of it |
| `--ui-container` | `UContainer` max width (default `80rem`) |
| `--ui-header-height` | `UHeader` height (default `4rem`) |

Changing `--ui-radius` also affects your own markup and third-party components.

## Focus outline

Components draw a `focus-visible` outline tinted by their `color` prop (`outline-primary/25`). To force one color app-wide, add rules **outside** any `@layer`:

```css
*,
::before,
::after { @apply outline-primary/25; }

*:focus-visible,
*:has(> a:focus-visible) { --tw-ring-color: var(--ui-primary); }
```

## Color mode

`@nuxtjs/color-mode` is registered automatically. Use `useColorMode()` or the ready-made components: `UColorModeButton`, `UColorModeSwitch`, `UColorModeSelect`, `UColorModeAvatar`, `UColorModeImage`.

```vue
<script setup lang="ts">
const colorMode = useColorMode()
const isDark = computed({
  get: () => colorMode.value === 'dark',
  set: (v) => { colorMode.preference = v ? 'dark' : 'light' }
})
</script>

<template>
  <ClientOnly v-if="!colorMode?.forced">
    <UButton :icon="isDark ? 'i-lucide-moon' : 'i-lucide-sun'" color="neutral" variant="ghost" @click="isDark = !isDark" />
    <template #fallback><div class="size-8" /></template>
  </ClientOnly>
</template>
```

Dark styles are just `dark:` variants; all semantic utilities switch automatically, so **never** write `dark:text-white` when `text-highlighted` exists.

<!--
Source references:
- https://ui.nuxt.com/docs/getting-started/theme/design-system
- https://ui.nuxt.com/docs/getting-started/theme/css-variables
- https://ui.nuxt.com/docs/getting-started/integrations/color-mode/nuxt
-->
