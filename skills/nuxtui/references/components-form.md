---
name: nuxtui-components-form
description: Nuxt UI forms — UForm validation with Standard Schema, UFormField, inputs, selects, checkbox/radio/switch, file upload, date pickers.
---

# Form Components

## UForm + UFormField

`UForm` validates `state` against any [Standard Schema](https://github.com/standard-schema/standard-schema) library (Valibot, Zod, Yup, Joi, Superstruct, Regle) — none is bundled, install the one you use.

```vue
<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Must be at least 8 characters'),
  tags: z.array(z.string()).min(1, 'Pick at least one')
})
type Schema = z.output<typeof schema>

const state = reactive({ email: '', password: '', tags: [] })

async function onSubmit(event: FormSubmitEvent<Schema>) {
  await $fetch('/api/signup', { method: 'POST', body: event.data })
}
</script>

<template>
  <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
    <UFormField label="Email" name="email" required>
      <UInput v-model="state.email" type="email" class="w-full" />
    </UFormField>
    <UFormField label="Password" name="password" hint="Min 8 chars">
      <UInput v-model="state.password" type="password" />
    </UFormField>
    <UButton type="submit" label="Sign up" />
  </UForm>
</template>
```

Key behavior:

- `@submit` fires only when validation passes; `event.data` is the **parsed/transformed** output (`transform: false` to skip schema transforms).
- Errors are routed to the `UFormField` whose `name` matches. Nested paths use dot notation (`user.email`).
- Array item errors carry the index (`tags.0`); use `error-pattern="/^tags\..+/"` on the field to match them all.
- `validateOn` defaults to `['input', 'blur', 'change']`; `validateOnInputDelay` 300ms. Submit always validates.
- `validate` prop adds custom logic returning `{ name, message }[]` — usable with `schema`.
- `@error` receives `FormErrorEvent` for focusing/scroll to the first failing field.
- `loading-auto` (default `true`) disables inputs during submit — focused inputs lose focus.
- `nested` + `name` attach a sub-form to its parent, validated together.
- `disabled` disables every input inside.

`UFormField` props: `name`, `label`, `description`, `hint`, `help`, `required`, `error` (string/boolean override), `size`, `orientation` (`vertical`/`horizontal`), `eager-validation`, `validate-on-input-delay`.

## Inputs

```vue
<UInput v-model="q" placeholder="Search" icon="i-lucide-search" loading />
<UInput v-model="email" type="email" autocomplete="email" />
<UInput v-model="amount" type="number" :min="0" />
<UTextarea v-model="bio" autoresize :maxrows="6" />
<UInputNumber v-model="qty" :min="1" :max="99" />
<UInputRating v-model="rating" :max="5" />
<UInputTags v-model="tags" />
<UPinInput v-model="code" :length="6" />
```

Input props: `type`, `placeholder`, `icon`, `leading`/`trailing` (+ `#leading`/`#trailing` slots), `loading`, `color`, `variant` (`outline` default, `soft`, `subtle`, `ghost`, `none`), `size`, `highlight` (ring like focus), `fixed` (keep mobile font size), `autofocusDelay`. All native input attributes pass through.

`UInputTags` errors include indices — combine with `error-pattern` on the field.

## Select family

| Component | Use when |
|---|---|
| `USelect` | Small, static list; plain dropdown without search |
| `USelectMenu` | Searchable, multi-select, groups, custom item content — the default choice |
| `UInputMenu` | Free-text input **with** suggestions (autocomplete/combobox), allows new values |
| `UListbox` | Always-visible selectable list (no trigger) |
| `UCommandPalette` | Global fuzzy search across grouped commands |

```vue
<USelectMenu v-model="user" :items="users" label-key="name" value-key="id" class="w-48" />
<USelectMenu v-model="tags" :items="tags" multiple />
<USelect v-model="status" :items="['Backlog', 'Todo', 'Done']" />
<UInputMenu v-model="query" :items="suggestions" create-item />
```

- `items` accepts primitives, `{ label, value, icon, avatar, chip, description, disabled, onSelect, slot, class, ui }`, nested groups (array of arrays), or `{ label, items }` groups.
- By default the **whole object** is the value; use `value-key` to bind one property and `label-key` to change the display key. `by` controls identity comparison.
- `SelectMenu` always has a search input inside the menu (`filter-fields`, `filter-function`); `InputMenu` puts the search in the trigger and adds `create-item` for new values.
- `multiple` for multi-select. Form integration: give the field a `name`, and the component works with `UForm` validation.

`UColorPicker`, `UFileUpload` (`v-model` of `File[]` or `FileUploadItem[]`), `UCalendar`, `UInputDate` (`range`), `UInputTime` fill the rest of the set.

## Boolean & choice controls

```vue
<UCheckbox v-model="agree" label="Accept terms" />
<UCheckboxGroup v-model="roles" :items="['admin', 'editor']" />
<URadioGroup v-model="plan" :items="plans" />
<USwitch v-model="notify" label="Email me" />
<USlider v-model="volume" :min="0" :max="100" :step="5" />
```

- All accept `color`, `variant` (`CheckboxGroup`/`RadioGroup`: `list` | `card` | `table`), `size`, `disabled`, `required`, `label`, `description`.
- `UCheckboxGroup` / `URadioGroup` take `items` with `label`, `description`, `value`, `disabled`; `orientation` for layout.
- `USwitch` supports `loading`, `highlight`; `USlider` supports `min`, `max`, `step`, `orientation`, multiple values for a range.

## Validation pitfalls

- `v-model` targets must match the schema shape exactly (`state.email`, not a local ref) or errors never appear.
- Custom components used inside `UFormField` must emit `blur`/`change`/`input` to trigger validation, or set `eager-validation`.
- Always give the submit button `type="submit"` inside `UForm`.
- Show server-side errors by setting `:error` on the relevant `UFormField`, or push into `state`-independent fields.

<!--
Source references:
- https://ui.nuxt.com/docs/components/form
- https://ui.nuxt.com/docs/components/form-field
- https://ui.nuxt.com/docs/components/input
- https://ui.nuxt.com/docs/components/textarea
- https://ui.nuxt.com/docs/components/select
- https://ui.nuxt.com/docs/components/select-menu
- https://ui.nuxt.com/docs/components/input-menu
- https://ui.nuxt.com/docs/components/listbox
- https://ui.nuxt.com/docs/components/checkbox
- https://ui.nuxt.com/docs/components/checkbox-group
- https://ui.nuxt.com/docs/components/radio-group
- https://ui.nuxt.com/docs/components/switch
- https://ui.nuxt.com/docs/components/slider
- https://ui.nuxt.com/docs/components/file-upload
- https://ui.nuxt.com/docs/components/calendar
- https://ui.nuxt.com/docs/components/input-date
- https://ui.nuxt.com/docs/components/input-tags
- https://ui.nuxt.com/docs/components/color-picker
-->
