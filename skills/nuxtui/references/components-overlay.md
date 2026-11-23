---
name: nuxtui-components-overlay
description: Nuxt UI overlays — Modal, Slideover, Drawer, Popover, Tooltip, DropdownMenu, ContextMenu, Toasts.
---

# Overlay Components

All overlays are trigger-based: default slot = trigger, `#content` (or `#body`/`#footer`) = panel. They teleport to `body` by default and stack correctly only inside `<UApp>` (which also enables programmatic overlays).

## Modal

```vue
<UModal v-model:open="open" title="Edit profile" description="Update your details.">
  <UButton label="Edit" />

  <template #body>
    <UForm … />
  </template>

  <template #footer>
    <UButton label="Save" @click="open = false" />
  </template>
</UModal>
```

Props: `title`, `description`, `overlay` (default `true`), `transition`, `fullscreen`, `scrollable`, `dismissible` (default `true`, controls outside-click/esc), `modal`, `default-open`, `unmount-on-hide`, `portal`. Slots: `default` (trigger), `content`, `header`, `body`, `footer`, `close`.

- Without a `title`/`description` Reka injects a visually hidden one for a11y — always provide one in real modals.
- Control open state from outside with `v-model:open` (or `default-open`), so the trigger can live anywhere.
- Events: `enter`, `after:enter`, `leave`, `after:leave`, plus `close:prevent`.

## Slideover & Drawer

Same API shape as Modal, different presentation:

```vue
<USlideover v-model:open="open" title="Filters" side="right" :ui="{ content: 'max-w-md' }">
  <UButton label="Filters" />
  <template #body>…</template>
</USlideover>

<UDrawer v-model:open="open" title="Share" direction="bottom" :snap-points="[0.5, 1]">
  <UButton label="Share" />
</UDrawer>
```

- `Slideover`: `side` (`top`/`right`/`bottom`/`left`), `inset`.
- `Drawer` (vaul-vue): `direction`, `snap-points`, `active-snap-point`, `dismissible`, `handle-only`, `should-scale-background`. Best for mobile bottom sheets.

## Programmatic overlays

Use `useOverlay` for modals opened from logic rather than a trigger:

```ts
const overlay = useOverlay()
const modal = overlay.create(LazyConfirmDialog)

if (await modal.open({ title: 'Delete?' })) deleteItem()
```

The overlay component must `emit('close', value)`. See [features-composables](features-composables.md).

## Popover

```vue
<UPopover mode="click" :content="{ side: 'bottom', align: 'start' }">
  <UButton label="Filters" trailing-icon="i-lucide-chevron-down" />
  <template #content>
    <div class="p-4 w-64">…</div>
  </template>
</UPopover>
```

Props: `mode` (`click` | `hover`), `open`/`default-open`, `open-delay`/`close-delay`, `content` (side/align/sideOffset/collisionPadding), `arrow`, `portal`, `dismissible`, and `reference` — an element/virtual element that can be swapped reactively (used by `useTour`).

## Tooltip

```vue
<UTooltip text="Copy to clipboard" :kbds="['meta', 'C']">
  <UButton icon="i-lucide-copy" />
</UTooltip>
```

Props: `text`, `kbds`, `content`, `arrow`, `delay-duration`, `reference`, `portal`. `UApp` provides a global `TooltipProvider`; per-app defaults go through its `tooltip` prop. Use `text` for short labels only — never essential content.

## DropdownMenu

```vue
<script setup lang="ts">
const items = [[
  { label: 'ben@acme.com', type: 'label' },
  { label: 'Profile', icon: 'i-lucide-user', to: '/profile' },
  { label: 'Copy id', icon: 'i-lucide-copy', kbds: ['meta', 'C'], onSelect: copyId }
], [
  { label: 'Delete', icon: 'i-lucide-trash', color: 'error', onSelect: confirmDelete }
]]
</script>

<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }">
    <UButton icon="i-lucide-ellipsis-vertical" color="neutral" variant="ghost" />
  </UDropdownMenu>
</template>
```

- `items` is an array of arrays: each inner array is a group separated by dividers.
- Item keys: `label`, `description`, `icon`, `avatar`, `color`, `type` (`link` | `label` | `separator` | `checkbox`), `kbds`, `checked`, `disabled`, `loading`, `to`/`href`, `onSelect`, `children` (submenu), `filter` (searchable submenu), `slot`, `class`, `ui`.
- `checkbox` items emit `onUpdateChecked`.
- Pair with `extractShortcuts(items)` so declared `kbds` actually work.

## ContextMenu

Same `items` API as DropdownMenu, opened by right-click. Wrap the target in the default slot; `:content` positions the menu.

## Toast

Toasts are rendered once by `UApp` and triggered via `useToast().add(...)`; `<UToast>` is the presentation component (not usually instantiated directly). See [features-composables](features-composables.md) for options.

## Choosing

| Need | Use |
|---|---|
| Focused task, must block the page | `UModal` |
| Side panel / filters / details | `USlideover` |
| Mobile bottom sheet with snap points | `UDrawer` |
| Anchored rich content or mini-form | `UPopover` |
| Short hint on hover | `UTooltip` |
| Actions list from a button | `UDropdownMenu` |
| Actions list from right-click | `UContextMenu` |
| Global fuzzy search | `UCommandPalette` |
| Transient feedback | `useToast` |

<!--
Source references:
- https://ui.nuxt.com/docs/components/modal
- https://ui.nuxt.com/docs/components/slideover
- https://ui.nuxt.com/docs/components/drawer
- https://ui.nuxt.com/docs/components/popover
- https://ui.nuxt.com/docs/components/tooltip
- https://ui.nuxt.com/docs/components/dropdown-menu
- https://ui.nuxt.com/docs/components/context-menu
- https://ui.nuxt.com/docs/components/toast
-->
