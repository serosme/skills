---
name: nuxtui-components-dashboard
description: Nuxt UI dashboard layout — DashboardGroup, DashboardSidebar, DashboardPanel, Navbar, Toolbar, Search, and the standalone Sidebar.
---

# Dashboard Components

Standard admin layout: group → sidebar + panel → navbar/toolbar → content.

```vue [layouts/dashboard.vue]
<template>
  <UDashboardGroup storage="local" storage-key="dashboard">
    <UDashboardSidebar collapsible resizable :default-size="18">
      <template #header>
        <ULink to="/" class="font-semibold">Acme</ULink>
      </template>

      <UNavigationMenu :items="items" orientation="vertical" />

      <template #footer>
        <UDashboardSearchButton />
      </template>
    </UDashboardSidebar>

    <UDashboardSearch shortcut="meta_k" :groups="searchGroups" />

    <slot />
  </UDashboardGroup>
</template>
```

```vue [pages/index.vue]
<template>
  <UDashboardPanel id="home" :default-size="82">
    <template #header>
      <UDashboardNavbar title="Overview">
        <template #right>
          <UButton icon="i-lucide-plus" label="New" />
        </template>
      </UDashboardNavbar>
      <UDashboardToolbar>
        <template #left><UInput placeholder="Filter…" /></template>
      </UDashboardToolbar>
    </template>

    <template #body>
      <UPageGrid>…</UPageGrid>
    </template>
  </UDashboardPanel>
</template>
```

## DashboardGroup

Context provider for the sidebar/panel split; also owns resize state persistence. Props: `storage` (`'local'` | `'session'` | custom), `storage-key`, `storage-options`, `persistent`, `unit`. Slots: `default` (sidebar + panels + extras like `UDashboardSearch`).

## DashboardSidebar

- `resizable`, `default-size`, `min-size`, `max-size`, `unit` — drag-to-resize; state persists via the group's `storage` (`cookie` by default, or `local`).
- `collapsible` (`true` | `false` | `'offcanvas'` | `'icon'`), `collapsed-size`.
- `side` (`left` | `right`), `mode` (`slideover` | `modal` | `drawer`), `menu` (props for that mobile component), `toggle`, `toggle-side`, `auto-close`.
- Slots: `header`, `default` (menu area), `footer`, `content`, `toggle`, `resize-handle`.

When `resizable` is on there is no single root element — wrap it (`<div class="flex">`) if you need one for transitions.

## DashboardPanel

The content region next to the sidebar. Props: `id` (required for persisted sizes), `default-size`, `min-size`, `max-size`, `resizable`. Slots: `header` (navbar + toolbar), `body`, `footer`, `resize-handle`.

`UDashboardResizeHandle` renders the draggable divider when composing panels manually.

## DashboardNavbar / Toolbar

`UDashboardNavbar`: `title`, `description`, `toggle`, `toggle-side`; slots `left`, `default` (title area), `right`, `toggle`. A mobile sidebar toggle is injected automatically.
`UDashboardToolbar`: `left` / `default` / `right` slots; sits directly under the navbar inside the panel `header` slot.

## DashboardSearch / SearchButton

`UDashboardSearch` extends `UCommandPalette` and binds `meta_k` (configurable via `shortcut`) — mount once inside `UDashboardGroup`. `UDashboardSearchButton` is the trigger (shows the shortcut hint) for sidebars/navbars.

## Standalone Sidebar

`USidebar` is the lightweight variant (no persistence/resize): `variant` (`sidebar` | `floating` | `inset`), `collapsible` (`offcanvas` | `icon` | `none`), `side`, `title`, `description`, `close`, `v-model:open` (expanded on desktop, menu on mobile), slots `header` / `default` / `footer`. Use it for chat panels or settings drawers; use `UDashboardSidebar` inside `UDashboardGroup` for apps.

## Checklist

- Every panel needs a stable `id` for size persistence.
- Keep the search palette inside the group so it inherits context.
- Use `UPageGrid` / `UPageCard` inside `#body` for dashboard cards instead of raw grids.

<!--
Source references:
- https://ui.nuxt.com/docs/components/dashboard-group
- https://ui.nuxt.com/docs/components/dashboard-sidebar
- https://ui.nuxt.com/docs/components/dashboard-panel
- https://ui.nuxt.com/docs/components/dashboard-navbar
- https://ui.nuxt.com/docs/components/dashboard-toolbar
- https://ui.nuxt.com/docs/components/dashboard-search
- https://ui.nuxt.com/docs/components/sidebar
-->
