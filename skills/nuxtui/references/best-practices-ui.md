---
name: nuxtui-best-practices-ui
description: Practical patterns and pitfalls when building UIs with Nuxt UI — component selection, form wiring, overlays, theming, accessibility.
---

# UI Patterns & Pitfalls

## Component selection

| Need | Use | Not |
|---|---|---|
| Blocking task, confirm, form | `UModal` | `USlideover` |
| Side panel, filters, details drawer | `USlideover` | `UModal` |
| Mobile bottom sheet / snap points | `UDrawer` | `USlideover` |
| Anchored mini-UI, date picker | `UPopover` | `UDropdownMenu` |
| Action list from a button | `UDropdownMenu` | `UPopover` + buttons |
| Short hint | `UTooltip` | `UPopover` |
| Global search | `UCommandPalette` | `UInput` + results list |
| Small static options | `USelect` | `USelectMenu` |
| Searchable / multi-select / rich items | `USelectMenu` | `USelect` |
| Free text + suggestions | `UInputMenu` | `USelectMenu` |
| Transient feedback | `useToast()` | `UAlert` |
| Persistent inline message | `UAlert` | toast |
| App-wide announcement | `UBanner` | `UAlert` |
| Data grid with sort/filter/paginate | `UTable` | hand-rolled table |
| Hierarchical list | `UTree` | nested divs |
| FAQ / disclosure | `UAccordion` | multiple `UCollapsible` |
| Route-based sections | `UNavigationMenu` / `UTabs` with `to` | stateful `UTabs` |
| Zero state | `UEmpty` | plain text |
| Loading placeholder | `USkeleton` | spinner everywhere |

## Forms

- Bind controls to the same object passed as `state`: `v-model="state.email"`. Local copies silently break error routing.
- Every control that should show errors needs `UFormField name="…"`; nested objects use `email` / `user.email`.
- Give the submit button `type="submit"` — `@submit` on `UForm` only fires after successful validation.
- For async submit, rely on `loading-auto` or set `loading` yourself; don't mutate `pending` inside the field.
- Array-valued inputs (`UInputTags`, `UCheckboxGroup`) report `tags.0` errors — use `error-pattern`.
- Server errors: `field.setError(...)` is not available; set `:error` on the `UFormField`, or feed a custom `validate` returning `{ name, message }`.

## Overlays

- All overlays need `<UApp>` at the root; without it tooltips/toasts/programmatics fail silently or throw.
- Prefer `v-model:open` when the trigger lives outside the overlay.
- Programmatic flows: `const ok = await modal.open()` — requires the child to `emit('close', value)`.
- Always set `title`/`description` (or a `#header` slot) for screen readers; Reka injects a hidden one only when absent, which is worse for UX.
- Deep-link overlays (`?modal=settings`) by watching the route and `v-model:open` — don't stack triggers.

## Lists and `items`

- One shape everywhere: `{ label, icon, avatar, description, disabled, slot, class, ui }`; add `to`, `children`, `content`, `value`, `kbds` as the component requires.
- Use `value-key` / `label-key` when your data objects are not `{ label, value }` — otherwise the whole object is bound.
- Provide stable keys with `get-key` on `UTree` and unique `id`s for grouping components (CommandPalette groups, drawers, panels).
- To customize one item's markup, set `slot: 'foo'` on the item and provide `#foo` — not a `v-if` chain in the default slot.

## Theming

- Semantic tokens only: `text-highlighted`, `text-muted`, `bg-elevated`, `border-default`, `text-primary`. Raw palette classes break dark mode and the theme editor.
- Global tweaks belong in `app.config.ts` (`ui.colors`, `ui.<component>.slots`); tokens (`--ui-*`, `@theme`) belong in `main.css`.
- For radius scale, change `--ui-radius` once instead of per-component `rounded-*`.
- Direction: use `ms/me`, `ps/pe`, `start/end`, `text-start` so RTL locales work.

## Async data

- `useAsyncData`/`useLazyFetch` + `UTable loading` + `USkeleton` for initial paint; `UEmpty` when the result set is empty.
- Feedback on mutations: `useToast().promise()` for save/upload flows.
- Server-side tables: `manual-pagination`/`manual-filtering`/`manual-sorting` + explicit `pageCount`; otherwise TanStack slices already-paged data.

## Accessibility

- Icon-only buttons need `aria-label` (or `label` + `square` won't render text): `<UButton icon="i-lucide-x" aria-label="Close" />`.
- Don't put essential content in `UTooltip`; it is hover-only.
- Keep `title`/`description` on `UModal`, `USlideover`, `UDrawer`; add `aria-label` on `UChart`.
- Use `UFormField` labels instead of placeholder-only inputs — placeholders disappear on input.
- `UKbd`/`kbds` are decorative; the real shortcut must be registered with `defineShortcuts`.

## Performance

- Use `Lazy*` components for overlays and route-level components; they code-split.
- Virtualize large tables (`virtualize`) or trees instead of rendering thousands of rows.
- `ui.experimental.componentDetection` limits generated theme files to used components in big apps.
- Avoid `watch(..., { deep: true })` on table data; pass `watch-options` to `UTable` instead.
- Batch layout overrides in `app.config.ts` rather than repeating `ui` props everywhere.

## Frequent mistakes

| Symptom | Cause |
|---|---|
| Components unstyled | Missing `@import "@nuxt/ui"` in the CSS entry |
| Toasts never appear | Missing `<UApp>` wrapper |
| `ui` override ignored | Wrong slot key — read `.nuxt/ui/<component>.ts` |
| Dark mode looks wrong | Raw palette classes instead of semantic tokens |
| Form errors never show | `name` mismatch or `v-model` not on `state` |
| SelectMenu binds an object | Need `value-key` |
| Slot function kills layer styles | Slot functions replace classes; set them once |
| Hydration mismatch in Splitter | No stable `id` / mixed `defaultSize` |

<!--
Source references:
- https://ui.nuxt.com/docs/getting-started/theme/components
- https://ui.nuxt.com/docs/getting-started/theme/css-variables
- https://ui.nuxt.com/docs/components/form
- https://ui.nuxt.com/docs/composables/use-overlay
- https://ui.nuxt.com/docs/components/table
-->
