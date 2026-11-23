---
name: nuxtui-features-composables
description: Nuxt UI composables — useToast, useOverlay, defineShortcuts, extractShortcuts, useScrollShadow, useTour.
---

# Composables

All are auto-imported (Vue: `@nuxt/ui/composables` when auto-import is disabled).

## useToast

Requires `<UApp>` (it renders Reka's `ToastProvider`). Max 5 toasts at once by default; the oldest is dropped. Set `toaster.max` on `UApp` to change it.

```ts
const toast = useToast()

toast.add({ title: 'Saved', description: 'All good.', color: 'success', icon: 'i-lucide-check' })
const t = toast.add({ title: 'Uploading…', duration: 0 }) // keep open
toast.update(t.id, { title: 'Done', color: 'success' })
toast.remove(t.id)
toast.clear()
```

Key `add()` options: `id` (reuse merges), `title`, `description`, `icon`, `avatar`, `color`, `orientation`, `close` (`false` hides it), `actions: ButtonProps[]`, `progress`, `duration` (ms, `0` = sticky), `onClick`, `onUpdateOpen`, `type: 'foreground' | 'background'`.

Promise helper (4.13+):

```ts
await toast.promise($fetch('/api/save', { method: 'POST' }), {
  loading: 'Saving...',
  success: d => ({ title: 'Saved', color: 'success' }),
  error: e => ({ title: (e as Error).message, color: 'error' })
})
```

## useOverlay

Programmatic Modal / Slideover / Drawer. `create()` returns a factory; `open()` returns a promise resolved by the component's `close` event (so the overlay component must `emit('close', value)`).

```ts
const overlay = useOverlay()
const modal = overlay.create(LazyConfirmDialog, { props: { title: 'Delete?' } })

const confirmed = await modal.open()   // value from emit('close', value)
```

Factory: `open(props?)`, `close(value?)`, `patch(props)`, `isOpen()`, plus `overlays` list. Global (by id): `overlay.open(id, props)`, `overlay.close(id, value)`, `overlay.patch(id, props)`, `overlay.closeAll()`, `overlay.unmount(id)`.

Options for `create`: `defaultOpen`, `props`, `destroyOnClose`. Use `Lazy*` components (`#components`) so overlay code is code-split.

## defineShortcuts

```ts
const open = ref(false)

const stop = defineShortcuts({
  meta_k: () => { open.value = !open.value },
  'g-d': () => navigateTo('/dashboard'),        // sequence
  escape: { handler: () => (open.value = false) },
  meta_s: { handler: save, usingInput: true }   // fires while typing in inputs
})
```

- `meta` maps to `⌘` on macOS and `Ctrl` elsewhere; `ctrl` is always Ctrl.
- `_` joins keys into a combination, `-` defines a sequence (`chainDelay`, default 800ms).
- Special keys: `escape`, `enter`, `tab`, `backspace`, `delete`, `space`, `arrowup/right/down/left`.
- Passing `false`/`null` to an entry disables it conditionally. Config may be a ref for reactive shortcuts.
- Return value removes the listener early.

## extractShortcuts

Derive shortcuts from menu items that declare `kbds`, so the menu and the keyboard stay in sync:

```ts
const items = [{ label: 'Save', icon: 'i-lucide-save', kbds: ['meta', 'S'], onSelect: save }]
defineShortcuts(extractShortcuts(items))
```

Recurses into `children` / `items`; separator `'_'` (combinations, default) or `'-'` (sequences).

## useScrollShadow

Fade edges of a scrollable element via `mask-image`; only applies when content overflows.

```ts
const el = useTemplateRef('el')
useScrollShadow(el, { size: 24, orientation: 'vertical' })
```

## useTour

Drives a guided tour with a single `UPopover` whose `reference` moves between steps.

```vue
<script setup lang="ts">
const card = useTemplateRef('card')
const tour = useTour([
  { target: '#cta', title: 'Get started' },
  { target: () => card.value, title: 'Profile', side: 'right' },
  { target: null, title: 'All set' } // null = center of viewport
])
</script>

<template>
  <UPopover :open="tour.open.value" :reference="tour.reference.value" :dismissible="false">
    <template #content>
      <UButton :disabled="!tour.hasPrev.value" @click="tour.prev()">Back</UButton>
      <UButton @click="tour.hasNext.value ? tour.next() : tour.finish()">
        {{ tour.hasNext.value ? 'Next' : 'Finish' }}
      </UButton>
    </template>
  </UPopover>
</template>
```

`target` accepts an id, CSS selector, element, virtual element, ref/getter, or `null`. Extra fields (`title`, `side`, …) pass through on `tour.current`. Options: `initialStep`, `loop`, `scrollIntoView`. Methods: `start`, `next`, `prev`, `goTo`, `finish`; state: `open`, `index`, `current`, `reference`, `total`, `hasNext`, `hasPrev`.

<!--
Source references:
- https://ui.nuxt.com/docs/composables/use-toast
- https://ui.nuxt.com/docs/composables/use-overlay
- https://ui.nuxt.com/docs/composables/define-shortcuts
- https://ui.nuxt.com/docs/composables/extract-shortcuts
- https://ui.nuxt.com/docs/composables/use-scroll-shadow
- https://ui.nuxt.com/docs/composables/use-tour
-->
