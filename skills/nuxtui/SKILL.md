---
name: nuxtui
description: Nuxt UI v4 — 125+ accessible Vue components on Tailwind CSS v4 + Reka UI. Use when building UIs, forms with validation, overlays, data tables, dashboards, landing pages, AI chat, or customizing theme colors and component slots.
metadata:
  author: Anthony Fu
  version: "2026.11.23"
  source: Generated from https://github.com/nuxt/ui, scripts located at https://github.com/antfu/skills
---

Nuxt UI is a Vue component library built on [Reka UI](https://reka-ui.com/) (accessible primitives) + [Tailwind CSS v4](https://tailwindcss.com/) + [Tailwind Variants](https://www.tailwind-variants.org/). Works in Nuxt, plain Vue (Vite), Laravel/AdonisJS (Vite + Inertia).

> The skill is based on Nuxt UI v4.13.0, generated at 2026-11-23.

## Rules (always apply)

1. **Wrap the app in `<UApp>`** — required for toasts, tooltips and programmatic overlays. It takes `locale`, `toaster` and `tooltip` props.
2. **Use semantic colors only** — `text-default`, `bg-elevated`, `border-muted`, `text-primary`… Never raw palette classes like `text-gray-500`; they break dark mode and theming.
3. **Override priority** — `class` / `ui` prop → `<UTheme>` → global config (`app.config.ts` `ui`) → theme defaults. Later wins; `tailwind-merge` dedupes.
4. **Slot names are not guessable** — read the generated theme file before styling deep parts: Nuxt `.nuxt/ui/<component>.ts`, Vue `node_modules/.nuxt-ui/ui/<component>.ts`, or `src/theme` on GitHub.
5. **Icons are `i-{collection}-{name}`** (`i-lucide-check`, `i-simple-icons-github`). Default collection is `lucide`.
6. **`items`-based components** (Select, SelectMenu, DropdownMenu, Tabs, Accordion, NavigationMenu, Stepper, CommandPalette…) share one array API: `{ label, icon, avatar, badge, description, disabled, slot, class, ui }` plus component-specific keys (`to`, `children`, `content`, `value`).

## Installation

Nuxt:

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
  <UApp><NuxtPage /></UApp>
</template>
```

Vue (Vite): `ui()` from `@nuxt/ui/vite` in `vite.config.ts`, `app.use(ui)` from `@nuxt/ui/vue-plugin` in `main.ts`, same two CSS imports, wrap with `<UApp>` and add `class="isolate"` on `#app`. See [core-installation](references/core-installation.md).

## Core

| Topic | Description | Reference |
|-------|-------------|-----------|
| Installation & Options | Nuxt/Vue setup, `prefix`, `fonts`, `colorMode`, `prose`, `theme.*`, `experimental` | [core-installation](references/core-installation.md) |
| Theming | `@theme` tokens, semantic colors, CSS variable utilities, radius, color mode | [core-theming](references/core-theming.md) |
| Component Customization | `ui`/`class` props, global config, `<UTheme>`, slot/variant overrides | [core-theme-customization](references/core-theme-customization.md) |
| Icons & Fonts | Iconify collections, `i-` names, bundling, `@nuxt/fonts` | [features-icons-fonts](references/features-icons-fonts.md) |
| i18n | 50+ locales, `locale` prop, `defineLocale`, `extendLocale`, RTL | [features-i18n](references/features-i18n.md) |
| Composables | `useToast`, `useOverlay`, `defineShortcuts`, `useScrollShadow`, `useTour` | [features-composables](references/features-composables.md) |

## Components

| Group | Components | Reference |
|-------|------------|-----------|
| Layout | App, Header, Footer, Main, Container, Link, Splitter, Sidebar, Error | [components-layout](references/components-layout.md) |
| Element | Button, Badge, Avatar, Icon, Card, Alert, Banner, Chip, Kbd, Progress, Empty, Timeline, User, Carousel | [components-element](references/components-element.md) |
| Form | Form, FormField, Input, Select, SelectMenu, InputMenu, Checkbox, Switch, Slider, FileUpload, Calendar | [components-form](references/components-form.md) |
| Overlay | Modal, Slideover, Drawer, Popover, Tooltip, DropdownMenu, ContextMenu, Toast | [components-overlay](references/components-overlay.md) |
| Navigation | NavigationMenu, Breadcrumb, Pagination, Tabs, Stepper, CommandPalette | [components-navigation](references/components-navigation.md) |
| Data | Table (TanStack), Tree, Accordion, Chart | [components-data](references/components-data.md) |
| Dashboard | DashboardGroup/Sidebar/Panel/Navbar/Toolbar/Search, Sidebar | [components-dashboard](references/components-dashboard.md) |
| Page | Page*, Pricing*, Blog*, AuthForm, Changelog* (marketing sections) | [components-page](references/components-page.md) |
| Chat | Chat*, ChatPalette (Vercel AI SDK) | [components-chat](references/components-chat.md) |
| Editor | Editor, EditorToolbar, drag handle, suggestion/mention/emoji menus | [features-editor](references/features-editor.md) |
| Content | Prose components, Nuxt Content integration, Content* components | [features-content](references/features-content.md) |

## Best Practices

| Topic | Description | Reference |
|-------|-------------|-----------|
| UI Patterns | Choosing components, forms, overlays, tables, a11y, common pitfalls | [best-practices-ui](references/best-practices-ui.md) |
