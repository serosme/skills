---
name: nuxtui-core-theme-customization
description: Override Nuxt UI component styles — ui/class props, global app.config theme, UTheme scoping, slot functions.
---

# Customizing Components

Components are styled with [Tailwind Variants](https://www.tailwind-variants.org/): each component theme declares `slots`, `variants`, `compoundVariants`, `defaultVariants`. `tailwind-merge` runs on every slot, so conflicting classes are resolved predictably.

## Priority (lowest → highest)

1. Theme defaults (slot base + matched variants)
2. Global config — `app.config.ts` `ui.<component>` (Nuxt) / `ui({ ui })` (Vue)
3. `<UTheme>` on a subtree
4. `ui` prop
5. `class` prop

## `ui` prop — target individual slots

```vue
<UButton trailing-icon="i-lucide-chevron-right" ui={{ trailingIcon: 'size-3 rotate-90' }} />
```

Slot keys are component-specific. Find them in the generated theme file (`.nuxt/ui/button.ts`), the "Theme" section of the component page, or `src/theme/<component>.ts`.

- Button: `base`, `label`, `leadingIcon`, `leadingAvatar`, `leadingAvatarSize`, `trailingIcon`
- Card: `root`, `header`, `title`, `description`, `body`, `footer`
- Modal: `overlay`, `content`, `header`, `wrapper`, `body`, `footer`, `title`, `description`, `close`
- FormField: `root`, `wrapper`, `labelWrapper`, `label`, `container`, `description`, `error`, `hint`
- `ULink` / `UIcon` have **no** `ui` prop — use `class`.

## `class` prop — root slot

```vue
<UButton class="font-bold rounded-full" />
```

`class` always lands on the `root`/`base` slot, so it is the shortest override for the outer element.

## Global config

Structurally identical to the theme object:

```ts [app/app.config.ts]
export default defineAppConfig({
  ui: {
    colors: { primary: 'blue', neutral: 'zinc' },
    button: {
      slots: { base: 'font-bold' },
      variants: { size: { md: { leadingIcon: 'size-4' } } },
      compoundVariants: [{ color: 'neutral', variant: 'outline', class: 'ring-default hover:bg-accented' }],
      defaultVariants: { color: 'neutral', variant: 'outline' }
    }
  }
})
```

Classes are **merged** onto defaults. To *replace* a slot's classes, pass a function — it receives the default classes:

```ts
ui: { button: { slots: { label: () => 'text-base font-bold' } } }
```

In layers, set a slot function only once: Nuxt merges layers with `defuFn`, so the last function wins and other layers' classes are lost.

## `<UTheme>` — scoped overrides

Applies slot/variant overrides to all descendants without touching the rest of the app. Beats global config; `ui`/`class` props still win.

```vue
<UTheme :ui="{ button: { slots: { base: 'rounded-full' } } }">
  <slot />
</UTheme>
```

## Variant-level control

- `theme.defaultVariants` (`{ color, size }`) changes defaults for every component using `md` / `primary`.
- `theme.unstyled: true` removes all default classes, keeping structure — then supply your own classes.
- `theme.transitions: false` disables component transitions.
- Passing a `false`/`null` value to a boolean prop (e.g. `:bordered="false"`) is not universal — check the component's variants first.

## Practical notes

- Don't restyle with raw colors (`bg-gray-100`); override the semantic token (`bg-elevated`) or the component slot.
- When a component renders `data-slot="…"` attributes you can also target them from CSS, but `ui` is more robust.
- If a `ui` key does nothing, the key name is wrong — read the generated theme file rather than retrying.

<!--
Source references:
- https://ui.nuxt.com/docs/getting-started/theme/components
-->
