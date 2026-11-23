---
name: nuxtui-components-layout
description: Nuxt UI layout components — App, Header, Footer, Main, Container, Link, Splitter, Sidebar, Error.
---

# Layout Components

Most apps follow `<UApp>` → `<UHeader>` → `<UMain>` → `<UFooter>`:

```vue [app.vue]
<template>
  <UApp>
    <UHeader title="Acme" to="/">
      <UNavigationMenu :items="items" />
      <template #right>
        <UColorModeButton />
        <UButton label="Sign in" to="/login" />
      </template>
    </UHeader>

    <UMain>
      <NuxtPage />
    </UMain>

    <UFooter>© {{ new Date().getFullYear() }} Acme</UFooter>
  </UApp>
</template>
```

`UHeader` + `UMain` + `UError` share `--ui-header-height` so full-height layouts work without magic numbers.

## App

Required root wrapper. Provides Reka `ConfigProvider` (direction, body-lock behavior), `ToastProvider`, `TooltipProvider` and the portal for programmatic overlays.

Props: `locale`, `toaster` (`null` disables, `toaster.max`), `tooltip`, `portal`, plus `ConfigProvider` props (`dir`, `scrollBody`, …).

## Header

Renders `<header>` with `left` / `default` / `right` slots; `body`/`content` slots customize the mobile menu. Props: `title` (default `'Nuxt UI'`), `to` (default `/`), `mode` (`modal` | `slideover` | `drawer`), `menu` (`{ align, side, … }`). `#title` slot replaces the logo — keep `title` set for the link's `aria-label`.

## Footer / FooterColumns

`UFooter` renders `<footer>` with `left`, `default` (center), `right`, plus `top`/`bottom`. `UFooterColumns` renders link groups from `columns: { label, children: { label, to }[] }[]`.

## Main / Container

```vue
<UMain><UContainer><slot /></UContainer></UMain>
```

`UContainer` centers content at `--ui-container` (default `80rem`) with responsive padding. Use it instead of ad-hoc `max-w-7xl mx-auto px-4`.

## Link

Wraps `<NuxtLink>`/`<RouterLink>` (via `custom`) and adds Nuxt 2-style active matching:

```vue
<ULink to="/docs" active-class="text-primary" inactive-class="text-muted">Docs</ULink>
```

Props: `activeClass`, `inactiveClass`, `exact`, `exactQuery`, `exactHash`, `exactQuery="partial"`. Renders `<a>` when `to` is set, else `<button>` (override with `as`). No `ui` prop — style with `class`.

## Splitter

Resizable panes split by draggable handles (Reka `Splitter`). It fills its container's height, so the parent must define one.

```vue
<script setup lang="ts">
const items = [
  { defaultSize: 30, minSize: 20, class: 'flex items-center justify-center', slot: 'left' },
  { defaultSize: 70, slot: 'right' }
]
</script>

<template>
  <USplitter id="my-layout" :items="items" class="h-96">
    <template #left>Left</template>
    <template #right>Right</template>
  </USplitter>
</template>
```

Item keys: `defaultSize`, `minSize`, `maxSize`, `collapsible`, `collapsedSize`, `sizeUnit` (`'%'` default / `'px'`), `order`, `id`, `slot`, `class`, `ui.panel`. Items without `slot` use `panel-{index}`. For SSR set a stable `id` and give `defaultSize` to all items or none, otherwise hydration shifts the layout.

## Sidebar

Standalone collapsible sidebar: inline on desktop, `Modal`/`Slideover`/`Drawer` on mobile.

- `v-model:open` — expanded on desktop, menu visibility on mobile.
- `variant`: `sidebar` | `floating` | `inset`.
- `collapsible`: `offcanvas` | `icon` | `none`.
- Slots: `header`, `default`, `footer`; `close` prop renders a collapse button, `title`/`description` fill the header.

For dashboards with resize + persistence use `UDashboardSidebar` instead.

## Error

```vue [error.vue]
<script setup lang="ts">
import type { NuxtError } from '#app'
defineProps<{ error: NuxtError }>()
</script>

<template>
  <UApp>
    <UHeader />
    <UError :error="error" icon="i-lucide-file-x">
      <template #links>
        <UButton label="Back home" to="/" />
      </template>
    </UError>
  </UApp>
</template>
```

`UError` renders a full-height `<main>` below the header, showing `error.status`, `error.statusText` and `error.message` (all overridable via slots; `as` changes elements). Slots: `leading`, `statusCode`, `statusMessage`, `message`, `links`.

<!--
Source references:
- https://ui.nuxt.com/docs/components/app
- https://ui.nuxt.com/docs/components/header
- https://ui.nuxt.com/docs/components/footer
- https://ui.nuxt.com/docs/components/main
- https://ui.nuxt.com/docs/components/container
- https://ui.nuxt.com/docs/components/link
- https://ui.nuxt.com/docs/components/splitter
- https://ui.nuxt.com/docs/components/sidebar
- https://ui.nuxt.com/docs/components/error
-->
