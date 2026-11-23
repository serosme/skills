---
name: nuxtui-components-navigation
description: Nuxt UI navigation — NavigationMenu, Breadcrumb, Pagination, Tabs, Stepper, CommandPalette.
---

# Navigation Components

## NavigationMenu

Horizontal (header) or vertical (sidebar) list of links, with optional nested dropdowns.

```vue
<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const items: NavigationMenuItem[] = [
  {
    label: 'Guide',
    icon: 'i-lucide-book-open',
    children: [{
      label: 'Installation',
      description: 'Get started in 2 minutes',
      icon: 'i-lucide-download',
      to: '/docs/installation'
    }]
  },
  { label: 'Pricing', to: '/pricing', active: true }
]
</script>

<template>
  <UNavigationMenu :items="items" />
  <UNavigationMenu :items="sidebar" orientation="vertical" collapsed />
</template>
```

- `orientation`: `horizontal` (default) | `vertical`. `collapsed` (vertical) shows icons only with tooltips.
- `variant`: `pill` (default) | `link`; `color`: semantic color of active/highlight.
- `highlight`, `highlight-color` mark items visually; `type="single"` allows one open vertical group (`v-model` controls it).
- Items support `label`, `icon`, `avatar`, `badge`, `chip`, `description`, `to`, `target`, `active`, `disabled`, `children`, `type` (`link` | `trigger` | `label`), `tooltip`, `popover`, `slot`, `class`, `ui`.

## Breadcrumb

```vue
<UBreadcrumb :items="[
  { label: 'Docs', icon: 'i-lucide-book-open', to: '/docs' },
  { label: 'Components', to: '/docs/components' },
  { label: 'Breadcrumb' }
]" />
```

Uses `items` with `label`, `icon`, `avatar`, `to`, `slot`. Add a `separator-icon` override globally via `app.config` (`ui.breadcrumb` slots) or the `separator` prop. Last item should not have `to`.

## Pagination

```vue
<UPagination v-model:page="page" :total="rows.length" :items-per-page="10" show-edges />
```

Props: `page` (`v-model:page`), `total`, `items-per-page`, `sibling-count`, `show-edges`, `disabled`, `color` (default `neutral`), `active-color` (default `primary`), `variant`, `size`. With tables, pass TanStack `getPageCount()` as `total`.

## Tabs

```vue
<UTabs
  v-model="tab"
  :items="[
    { label: 'Account', icon: 'i-lucide-user', content: 'Manage your account.' },
    { label: 'Password', icon: 'i-lucide-lock', slot: 'password' }
  ]"
  variant="link"
>
  <template #password><UInput type="password" /></template>
</UTabs>
```

- `variant`: `pill` (default) | `link`; `orientation`: `horizontal` | `vertical`; `color`, `size`.
- Items: `label`, `icon`, `avatar`, `badge`, `content` (rendered as text/markdown-ish), `value`, `disabled`, `slot`, `class`, `ui`. Custom panel markup goes through `slot`.
- For routing tabs, use `ULink` inside a `UNavigationMenu` or `variant="link"` + active item instead of Tabs.

## Stepper

```vue
<UStepper v-model="step" :items="[
  { title: 'Address', description: 'Where to ship', icon: 'i-lucide-house' },
  { title: 'Shipping', description: 'Choose a method', icon: 'i-lucide-truck' },
  { title: 'Checkout', icon: 'i-lucide-credit-card' }
]" linear />
```

- `orientation`: `horizontal` (default) | `vertical`; `linear` forces sequential navigation.
- Items: `title`, `description`, `icon`, `value`, `disabled`, `slot`. `v-model` holds the active `value`.
- Slots: `indicator`, `title`, `description`, `wrapper`; an item's `slot` key namespaces them (`#my-step-title`).

## CommandPalette

Fuzzy search (Fuse.js) across grouped commands — the standard ⌘K palette.

```vue
<script setup lang="ts">
const open = ref(false)
const search = ref('')
const groups = computed(() => [
  {
    id: 'links',
    label: 'Go to',
    ignoreFilter: search.value.startsWith('>'),
    items: [
      { label: 'Dashboard', icon: 'i-lucide-layout-dashboard', to: '/dashboard', kbds: ['g', 'd'] },
      { label: 'Settings', icon: 'i-lucide-cog', to: '/settings', kbds: ['meta', ','] }
    ]
  }
])

defineShortcuts({ meta_k: () => (open.value = !open.value) })
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'p-0 sm:max-w-lg' }">
    <UCommandPalette v-model:search-term="search" :groups="groups" :loading="pending" close />
  </UModal>
</template>
```

- Groups **require** an `id`; optional `label`, `slot`, `ignoreFilter`, `postFilter`, `highlightedIcon`.
- Items: `label`, `prefix`/`suffix`, `icon`, `avatar`, `chip`, `kbds`, `active`, `loading`, `disabled`, `children`, `placeholder`, `slot`, `onSelect`/`to`.
- Props: `groups`, `v-model:search-term`, `v-model` (selected items), `multiple`, `loading`, `placeholder`, `autofocus`, `close` (closes the palette on select), `search-delay`, `fuse` (Fuse.js options / `resultLimit`).
- Put it in a `UModal` (or `UDrawer` on mobile) with `ui.content: 'p-0'` for the canonical ⌘K UX.

<!--
Source references:
- https://ui.nuxt.com/docs/components/navigation-menu
- https://ui.nuxt.com/docs/components/breadcrumb
- https://ui.nuxt.com/docs/components/pagination
- https://ui.nuxt.com/docs/components/tabs
- https://ui.nuxt.com/docs/components/stepper
- https://ui.nuxt.com/docs/components/command-palette
-->
