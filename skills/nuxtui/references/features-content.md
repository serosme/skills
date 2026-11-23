---
name: nuxtui-features-content
description: Typography and content — Nuxt UI prose components, markdown rendering, and the Content* components for docs sites.
---

# Content & Typography

## Prose components

Nuxt UI styles rendered markdown with prose components (`ProseH1`, `ProseP`, `ProseCode`, `ProseTable`, `ProseCallout`, `ProseCard`, `ProseTabs`, …) so docs match the app theme. Enabled automatically with `@nuxt/content`, `@nuxtjs/mdc` or `@comark/nuxt`; otherwise set `ui: { prose: true }` (Nuxt) / `ui({ prose: true })` (Vue).

Inline usage: `import ProseCode from '@nuxt/ui/components/prose/Code.vue'`.

```vue
<!-- rendered markdown → prose components automatically -->
<ContentRenderer :value="page" />
<MDC :value="markdownString" />
<Markdown :value="streamingText" :plugins="[shiki()]" />
```

The prose set covers headers, text, lists, tables, images, embeds, code blocks, plus MDC blocks: `accordion`, `badge`, `callout`, `card`, `card-group`, `code-collapse`, `code-group`, `code-preview`, `code-tree`, `collapsible`, `field`, `field-group`, `icon`, `kbd`, `prompt`, `steps`, `tabs`. Use these in `.md` content instead of hand-written `<div>` wrappers.

Prose styling reads the same tokens as the rest of the UI (headings use `text-highlighted`, muted text `text-muted`), so no per-content CSS is needed.

## Nuxt Content setup

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/content'], // @nuxt/ui MUST come first
  css: ['~/assets/css/main.css']
})
```

```css [app/assets/css/main.css]
@import "tailwindcss";
@import "@nuxt/ui";

/* let Tailwind see classes used inside markdown */
@source "../../../content/**/*";
```

If `@nuxt/ui` is registered after `@nuxt/content`, prose components are not available.

## Content components

| Component | Purpose |
|---|---|
| `UContentNavigation` | Sidebar tree from `queryCollectionNavigation()`; `navigation` prop, `collapsible`, `default-open` |
| `UContentToc` | Table of contents from `page.body.toc.links`; `links`, `title`, `highlight` |
| `UContentSurround` | Prev/next page links from `surround` |
| `UContentSearch` | `UCommandPalette` + Nuxt Content search (Fuse.js client-side or FTS5 server-side) |
| `UContentSearchButton` | Trigger for the search palette (`UButton` props) |

```vue [layouts/docs.vue]
<script setup lang="ts">
const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')
const route = useRoute()
const { data: page } = await useAsyncData(route.path, () => queryCollection('docs').path(route.path).first())
</script>

<template>
  <UPage>
    <template #left>
      <UPageAside>
        <UContentNavigation :navigation="navigation" highlight />
      </UPageAside>
    </template>

    <UPageHeader :title="page?.title" :description="page?.description" />
    <UPageBody>
      <ContentRenderer v-if="page" :value="page" />
      <UContentSurround :surround="page?.body?.surround" />
    </UPageBody>

    <template #right>
      <UContentToc :links="page?.body?.toc?.links" />
    </template>
  </UPage>
</template>
```

## Notes

- Add `@source` directives for content directories — Tailwind's default scan ignores `.md`, so `text-primary` in markdown silently produces nothing.
- `UContentSearch` requires `@nuxt/content`; register `UDashboardSearch` (or a plain `UCommandPalette`) when you are not on Nuxt Content.
- Markdown components support streaming (`@comark/*`) — use them for AI output rather than `v-html`.

<!--
Source references:
- https://ui.nuxt.com/docs/typography
- https://ui.nuxt.com/docs/getting-started/integrations/content
- https://ui.nuxt.com/docs/components/content-navigation
- https://ui.nuxt.com/docs/components/content-toc
- https://ui.nuxt.com/docs/components/content-surround
- https://ui.nuxt.com/docs/components/content-search
-->
