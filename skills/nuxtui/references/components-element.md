---
name: nuxtui-components-element
description: Nuxt UI element components — Button, Badge, Avatar, Icon, Card, Alert, Banner, Chip, Kbd, Progress, Empty, Timeline, User, Carousel, Marquee, Collapsible, FieldGroup.
---

# Element Components

Shared variant props: `color` (`primary` `secondary` `success` `info` `warning` `error` `neutral`), `variant`, `size` (`xs` `sm` `md` `lg` `xl`). Defaults come from `theme.defaultVariants`.

| Component | Variants |
|---|---|
| Button / Badge | `solid` `outline` `soft` `subtle` `ghost` `link` (Button) / `solid` `outline` `soft` `subtle` (Badge) |
| Card | `solid` `outline` (default) `soft` `subtle` |
| Alert | `solid` `outline` `soft` `subtle`, `orientation: 'horizontal' \| 'vertical'` |
| Empty | `outline` (default), `size` |

## Button

```vue
<UButton label="Save" icon="i-lucide-save" loading-auto @click="save" />
<UButton to="/docs" color="neutral" variant="outline" trailing-icon="i-lucide-arrow-right" />
<UButton icon="i-lucide-trash" color="error" variant="ghost" square />
<UButton label="Full width" block size="lg" />
```

Props extend `ULink`, so `to`, `target`, `active-class` style links. `loading-auto` shows a spinner while the `@click` promise is pending; `loading`/`loading-icon` for manual control. `leading`/`trailing` add text, `#leading`/`#trailing` slots for custom content. `active-color` / `active-variant` style the active route.

## Badge

```vue
<UBadge label="New" color="success" variant="subtle" />
<UBadge>v4.13</UBadge>
<UBadge icon="i-lucide-star" size="xs" />
```

## Avatar / AvatarGroup

```vue
<UAvatar src="/me.png" alt="Anthony" size="lg" />
<UAvatar icon="i-lucide-user" />            <!-- fallback icon -->
<UAvatar text="AF" />                        <!-- initials fallback, from alt/title -->
<UAvatarGroup :max="3">
  <UAvatar v-for="u in users" :key="u.id" :src="u.avatar" />
</UAvatarGroup>
```

`Avatar` auto-falls back: `src` → `icon` → initials derived from `alt`. `AvatarGroup` shows `+N` past `max`.

## Icon

`<UIcon name="i-lucide-check" />` — size via classes (`class="size-4"`), color via `text-*`. No `ui` prop.

## Card

```vue
<UCard variant="outline">
  <template #header>
    <h3 class="font-semibold">Title</h3>
  </template>
  Body
  <template #footer>
    <UButton label="Action" />
  </template>
</UCard>
```

`title` / `description` props render the header for you; `#header`, `#default`, `#footer` slots otherwise. Card is often just a surface: `variant="soft"` for subtle panels, `solid` for inverted emphasis.

## Alert

```vue
<UAlert
  color="warning"
  variant="subtle"
  icon="i-lucide-triangle-alert"
  title="Heads up"
  description="Your trial ends in 3 days."
  :actions="[{ label: 'Upgrade', color: 'warning' }]"
  close
/>
```

`actions: ButtonProps[]` renders buttons; `close` shows a dismiss button (`@update:open`); `#title`/`#description` for rich content.

## Banner

App-wide announcement bar, typically above `UHeader`. Props: `title`, `icon`, `color`, `to` (makes the whole banner a link), `close`. Dismiss state is not persisted — store it yourself if needed.

## Chip

Notification dot / label overlaid on children:

```vue
<UChip color="error" size="2xl" inset>
  <UAvatar src="/me.png" />
</UChip>
<UChip text="3" standalone />
```

## Kbd

```vue
<UKbd>⌘</UKbd><UKbd>K</UKbd>
<UKbd value="meta_k" />   <!-- renders platform-aware keys -->
```

## Progress

```vue
<UProgress :model-value="60" color="primary" />
<UProgress :model-value="[30, 20]" :max="100" />   <!-- segmented -->
```

`animation` (`carousel` | `swing` | `elastic`), `size`, `orientation`, `inverted`, `status`.

## Skeleton / Separator / Collapsible

```vue
<USkeleton class="h-4 w-32" />
<USeparator label="or" />
<UCollapsible v-model:open="open">
  <UButton label="Details" />
  <template #content><p>…</p></template>
</UCollapsible>
```

## Empty

```vue
<UEmpty
  icon="i-lucide-inbox"
  title="No messages"
  description="Nothing here yet."
  :actions="[{ label: 'Refresh', color: 'neutral' }]"
  variant="subtle"
/>
```

`loading` swaps the icon for a spinner. Use it for zero-states instead of hand-rolled divs.

## Timeline

`items: { title, description, icon, avatar, date, value, color }[]`, `orientation: 'vertical' | 'horizontal'`, `color`, `size`, `reverse`.

## User

`<UUser name="Anthony Fu" description="Nuxt team" :avatar="{ src }" to="/u/antfu" />` — avatar + name + description, becomes a link with `to`.

## Carousel / Marquee

```vue
<UCarousel v-slot="{ item }" :items="images" :prev="{ variant: 'solid' }" arrows>
  <img :src="item" class="rounded-lg" />
</UCarousel>

<UMarquee :pause-on-hover="true">…logos…</UMarquee>
```

`Carousel` wraps Embla: `orientation`, `loop`, `autoplay`, `align`, `arrows`, `dots`, `slides-to-scroll`.

## FieldGroup

Groups form controls visually (buttons, inputs, selects) with shared borders:

```vue
<UFieldGroup>
  <UInput placeholder="Search" />
  <UButton icon="i-lucide-search" />
</UFieldGroup>
```

Any component with `variant="field-group"` support (Button, Input, Select…) joins seamlessly.

## Toggle / ToggleGroup

Single icon toggle (`<UToggle v-model="bold" icon="i-lucide-bold" />`) and grouped selection (`UToggleGroup` with `items`) — good for toolbars; `variant`, `size`, `color`.

<!--
Source references:
- https://ui.nuxt.com/docs/components/button
- https://ui.nuxt.com/docs/components/badge
- https://ui.nuxt.com/docs/components/avatar
- https://ui.nuxt.com/docs/components/avatar-group
- https://ui.nuxt.com/docs/components/icon
- https://ui.nuxt.com/docs/components/card
- https://ui.nuxt.com/docs/components/alert
- https://ui.nuxt.com/docs/components/banner
- https://ui.nuxt.com/docs/components/chip
- https://ui.nuxt.com/docs/components/kbd
- https://ui.nuxt.com/docs/components/progress
- https://ui.nuxt.com/docs/components/empty
- https://ui.nuxt.com/docs/components/timeline
- https://ui.nuxt.com/docs/components/user
- https://ui.nuxt.com/docs/components/carousel
- https://ui.nuxt.com/docs/components/marquee
- https://ui.nuxt.com/docs/components/collapsible
- https://ui.nuxt.com/docs/components/field-group
- https://ui.nuxt.com/docs/components/toggle
- https://ui.nuxt.com/docs/components/toggle-group
-->
