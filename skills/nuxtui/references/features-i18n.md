---
name: nuxtui-features-i18n
description: Localize Nuxt UI components with built-in locales, defineLocale, extendLocale and RTL support.
---

# Internationalization

Nuxt UI ships 50+ locales plus a full translation system for component strings (close buttons, table empty state, command palette placeholder…). Pass a locale to `<UApp>` — everything below it is translated.

```vue [app.vue]
<script setup lang="ts">
import { fr } from '@nuxt/ui/locale'
</script>

<template>
  <UApp :locale="fr">
    <NuxtPage />
  </UApp>
</template>
```

The locale `code` (`en`, `en-GB`, `fr`, `ar`) also drives date/time formatting in `UCalendar`, `UInputDate`, `UInputTime`, and `dir` drives RTL layout for every component.

## Custom or regional locale

```ts
import type { Messages } from '@nuxt/ui'

// full custom locale
const myLocale = defineLocale<Messages>({
  name: 'My locale',
  code: 'en',
  dir: 'ltr',
  messages: { /* implement pairs */ }
})

// extend an existing one (regional variant / overrides)
const enAU = extendLocale(en, {
  code: 'en-AU',
  messages: { commandPalette: { placeholder: 'Search a component...' } }
})
```

`defineLocale` requires every message key. For tweaking a couple of strings prefer `extendLocale`.

## Switching languages

`ULocaleSelect` is a ready-made selector bound to the locale object:

```vue
<script setup lang="ts">
import { de, en, fr } from '@nuxt/ui/locale'
const locale = ref(en)
</script>

<template>
  <UApp :locale="locale">
    <ULocaleSelect v-model="locale" :locales="[en, fr, de]" />
    <NuxtPage />
  </UApp>
</template>
```

With `@nuxtjs/i18n` installed, `UApp` follows the active i18n locale automatically (4.12+), and `ULink`/`UButton to` localize internal links via `$localePath` (4.7+). Only the Nuxt UI locales matching `i18n.locales` are bundled. Set the `locale` prop explicitly to override.

RTL:

```ts [nuxt.config.ts]
i18n: { locales: [{ code: 'ar', language: 'ar', dir: 'rtl', name: 'العربية' }, { code: 'en', language: 'en' }] }
```

```vue [app.vue]
<script setup lang="ts">
const head = useLocaleHead()
useHead(() => ({ htmlAttrs: head.value.htmlAttrs }))
</script>
```

`UApp` sets `dir` from the locale; you only need `useLocaleHead` to set `<html lang dir>`.

## Notes

- App-level `locale` covers toasts, tooltips and programmatic overlays because they are rendered by `UApp`.
- Use logical direction utilities in custom markup: `ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start` — not left/right — so RTL keeps working.

<!--
Source references:
- https://ui.nuxt.com/docs/getting-started/integrations/i18n/nuxt
- https://ui.nuxt.com/docs/composables/define-locale
- https://ui.nuxt.com/docs/composables/extend-locale
- https://ui.nuxt.com/docs/components/locale-select
-->
