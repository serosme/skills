---
name: nuxtui-components-data
description: Nuxt UI data components — Table on TanStack Table v8 (sorting, pagination, selection, virtualization), Tree, Accordion, Chart.
---

# Data Components

## Table

`UTable` wraps [TanStack Table v8](https://tanstack.com/table/v8): it renders rows/columns and delegates state to TanStack. Without `columns`, columns are inferred from the keys of `data`.

```vue
<script setup lang="ts">
import { h, resolveComponent } from 'vue'
import { getPaginationRowModel } from '@tanstack/vue-table'
import type { TableColumn } from '@nuxt/ui'

const UBadge = resolveComponent('UBadge')
type Payment = { id: string, email: string, status: 'paid' | 'failed', amount: number }

const data = ref<Payment[]>([/* … */])
const columns: TableColumn<Payment>[] = [{
  accessorKey: 'id',
  header: '#'
}, {
  accessorKey: 'status',
  header: 'Status',
  cell: ({ row }) => h(UBadge, {
    color: row.getValue('status') === 'paid' ? 'success' : 'error',
    variant: 'subtle'
  }, () => row.getValue('status'))
}, {
  accessorKey: 'amount',
  header: 'Amount',
  meta: { class: { th: 'text-right', td: 'text-right font-medium' } }
}]

const pagination = ref({ pageIndex: 0, pageSize: 10 })
</script>

<template>
  <UTable
    v-model:pagination="pagination"
    :data="data"
    :columns="columns"
    :pagination-options="{ getPaginationRowModel: getPaginationRowModel() }"
  />
</template>
```

- `cell` / `header` return VNodes → use `h(resolveComponent('UBadge'), props, slots)` or import from `#components`; alternatively use the `#<column>-cell` slots.
- `meta.class.th` / `meta.class.td` / `meta.style` style individual columns; `meta.colspan` / `rowspan` for spans.
- Two-way state: `v-model:sorting`, `v-model:pagination`, `v-model:global-filter`, `v-model:column-filters`, `v-model:column-visibility`, `v-model:column-pinning`, `v-model:row-selection`, `v-model:expanded`, `v-model:row-pinning`.
- Enable features via `enable-sorting`, `enable-filtering`, `enable-row-selection`, `enable-expansion`, `enable-column-pinning`, and pass TanStack row models through `pagination-options`, `sorting-options`, etc.
- `loading`, `loading-color`, `loading-animation` (`carousel` | `carousel-inverse` | `swing` | `elastic`) for async data; `empty` for the no-data text.
- `sticky` (`true` | `'header'` | `'footer'`), `caption`, `virtualize` (+ `estimateSize`, `overscan`, `getScrollElement` for external scroll), `get-sub-rows` for tree data.
- Exposed `tableApi` (via `ref`) is the TanStack instance: `getState()`, `getFilteredRowModel()`, `setPageIndex()`.

Server-side data: fetch with `useLazyFetch(..., { server: false })` or `useAsyncData`, then pass `manual-pagination` / `manual-filtering` / `manual-sorting` with explicit `pageCount`, so TanStack does not slice again. Pair with `UPagination`:

```vue
<UPagination
  :page="(table?.tableApi?.getState().pagination.pageIndex || 0) + 1"
  :items-per-page="table?.tableApi?.getState().pagination.pageSize"
  :total="table?.tableApi?.getFilteredRowModel().rows.length"
  @update:page="p => table?.tableApi?.setPageIndex(p - 1)"
/>
```

### Sorting header

```ts
{
  accessorKey: 'email',
  enableSorting: true,
  header: ({ column }) => {
    const sorted = column.getIsSorted()
    return h(UButton, {
      color: 'neutral',
      variant: 'ghost',
      label: 'Email',
      icon: sorted ? (sorted === 'asc' ? 'i-lucide-arrow-up-narrow-wide' : 'i-lucide-arrow-down-wide-narrow') : 'i-lucide-arrow-up-down',
      onClick: () => column.toggleSorting(sorted === 'asc')
    })
  }
}
```

`enableSorting` also sets `aria-sort` on the `<th>`.

## Tree

Hierarchical list from `items` with `children`:

```vue
<UTree
  :items="files"
  :get-key="item => item.path"
  @select="onSelect"
/>
```

Item keys: `label`, `icon`, `trailingIcon`, `children`, `defaultExpanded`, `disabled`, `slot`, `onToggle`, `onSelect`, `class`, `ui`. Provide `get-key` (or `label-key`) for stable identities — duplicates break expansion state. Slots: `#item`, `#{slot}`, `#empty`.

## Accordion

```vue
<UAccordion
  type="single"
  collapsible
  :items="[{ label: 'Is it free?', content: 'Yes, MIT.' }, { label: 'Vue only?', content: 'Nuxt, Vue, Laravel, Adonis.' }]"
  :ui="{ content: 'text-muted' }"
/>
```

- `items`: `label`, `icon`, `trailingIcon`, `content`, `value`, `disabled`, `slot`, `class`, `ui`.
- `type` (`single` | `multiple`), `collapsible`, `v-model`/`default-value` hold the open item value(s).
- `#content` slot for rich panels; `#leading` / `#trailing` customize the trigger icons.

## Chart

Built on TanStack Charts (optional peer dep: `pnpm add @tanstack/charts`), rendered as SVG (SSR-safe).

```vue
<script setup lang="ts">
const data = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 305, mobile: 200 }
]
</script>

<template>
  <UChart
    type="area"
    :data="data"
    index="month"
    :categories="[{ key: 'desktop', label: 'Desktop' }, { key: 'mobile', label: 'Mobile' }]"
    aria-label="Visitors per month"
  />
</template>
```

- `type`: `line` (default) | `area` | `bar` | `donut`. For `donut`, each data row is a slice (index = label, first category = value).
- `categories` accepts strings (`['desktop', 'mobile']`) or objects with `key`, `label`, `color`.
- Colors come from `--ui-chart-1`…`--ui-chart-6`; override those CSS variables to retheme all charts.
- `aspect-ratio`, `initial-width` control layout; always pass `aria-label`.

<!--
Source references:
- https://ui.nuxt.com/docs/components/table
- https://ui.nuxt.com/docs/components/tree
- https://ui.nuxt.com/docs/components/accordion
- https://ui.nuxt.com/docs/components/chart
-->
