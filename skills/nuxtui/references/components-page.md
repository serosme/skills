---
name: nuxtui-components-page
description: Nuxt UI page/marketing sections — Page, PageHeader/Body/Card/Grid/List/Columns/CTA/Section, Pricing*, Blog*, Changelog*, AuthForm.
---

# Page Components

Pre-built sections for landing pages, blogs, docs and pricing. They are plain layout primitives (`UContainer` + slots) — composition, not configuration — and every slot can be overridden.

## Docs / content layout

```vue
<UPage>
  <template #left>
    <UPageAside><UContentNavigation :navigation="navigation" /></UPageAside>
  </template>

  <UPageHeader headline="Guide" title="Installation" description="…" :links="[{ label: 'Nuxt', to: '/nuxt' }]" />
  <UPageBody>
    <ContentRenderer :value="doc" />
  </UPageBody>

  <template #right>
    <UContentToc :links="doc.body.toc.links" />
  </template>
</UPage>
```

- `UPage` — optional `left` / `right` columns; centered single column otherwise.
- `UPageHeader` — `headline`, `title`, `description`, `links: ButtonProps[]`; slots `headline`, `title`, `description`, `links`.
- `UPageBody` — main content with prose styling and spacing.
- `UPageAside` — sticky side column (`side` left/right) used for navigation/TOC.
- `UPageAnchors` — in-page anchor list; `UContentSurround` — prev/next links.

## Landing sections

| Component | Purpose / key props |
|---|---|
| `UPageHero` | `title`, `description`, `links: ButtonProps[]`, `orientation`, `#title`/`#description`/`#links`, default slot for illustration |
| `UPageSection` | `headline`, `title`, `description`, `features: FeatureProps[]`, `links`; full-width container wrapper |
| `UPageFeature` | `title`, `description`, `icon`; used by PageSection `features` |
| `UPageCTA` | `title`, `description`, `links`, `orientation` (`horizontal`), default slot illustration |
| `UPageLogos` | `title`, `items` (icon names or `{ src, alt }`), default slot for custom logos |
| `UPageGrid` | responsive 1→3 column grid; supports `col-span`/`row-span` bento layouts |
| `UPageColumns` | multi-column layout for cards |
| `UPageCard` | `title`, `description`, `icon`, `to`, `variant`; image/illustration in default slot |
| `UPageList` | vertical stacked list, `divide` for separators |
| `UPageLinks` | `title`, `links: { label, icon, to }[]` |
| `UPageHeader` | shared page header used by docs and landing pages |

Compose hero → logos → sections → CTA inside `<UMain><UPage>…</UPage></UMain>`.

## Pricing

```vue
<UPricingPlans :plans="[
  { title: 'Solo', description: 'Indie hackers', price: '$249', billingCycle: '/year', features: ['One developer', 'Lifetime access'], button: { label: 'Buy now' }, highlight: true },
  { title: 'Team', description: 'Small teams', price: '$499', discount: '$399', billingPeriod: 'billed annually', features: ['5 developers'], button: { label: 'Contact' } }
]" />
```

- `UPricingPlan` props: `title`, `description`, `price`, `discount` (strikes `price`), `billingCycle`, `billingPeriod`, `badge`, `features`, `button`, `highlight`, `orientation`, `variant`, `to`.
- `UPricingPlans` = `plans: PricingPlanProps[]` with a shared layout.
- `UPricingTable` compares features across plans via `tiers` / `sections`.

## Blog & changelog

- `UBlogPost`: `title`, `description`, `date`, `authors: UserProps[]`, `image`, `badge`, `orientation` (`vertical` | `horizontal`), `to`.
- `UBlogPosts`: `posts: BlogPostProps[]`, `orientation` (`horizontal` default).
- `UChangelogVersions`: `versions: { name/tag, date, title, description, image, badge, content }[]`; forwards all `UChangelogVersion` slots (`#body`, `#header`, …).
- `UChangelogVersion`: single release entry.

## AuthForm

`UAuthForm` builds a login/signup/reset form from `fields` + a Standard Schema. It wraps `UForm`, so validation behaves identically.

```vue
<UAuthForm
  title="Welcome back"
  description="Sign in to your account."
  icon="i-lucide-lock"
  :schema="schema"
  :fields="[
    { name: 'email', type: 'email', label: 'Email', placeholder: 'you@acme.com' },
    { name: 'password', type: 'password', label: 'Password' },
    { name: 'remember', type: 'checkbox', label: 'Remember me' }
  ]"
  :providers="[{ label: 'GitHub', icon: 'i-simple-icons-github', color: 'neutral', block: true }]"
  :submit="{ label: 'Sign in', block: true }"
  @submit="onSubmit"
/>
```

- Field `type` picks the component: `checkbox` → `UCheckbox`, `select` → `USelectMenu`, `otp` → `UPinInput`, anything else → `UInput`. Field props are forwarded to `UFormField` + that control.
- Also supports `separator`, `loading`, `disabled`, `validate`, `validate-on`, `@error`.
- Wrap it in `UPageCard` for a centered card layout.

## Pitfalls

- These components render semantic containers with their own padding — don't nest `UContainer` inside `UPageSection`/`UPageHero`.
- For `UPricingPlan` use `price` + `billingCycle` rather than formatting the interval into the price string.
- `UPageGrid` already handles responsiveness; adding `grid-cols-*` on the child breaks the built-in breakpoints.

<!--
Source references:
- https://ui.nuxt.com/docs/components/page
- https://ui.nuxt.com/docs/components/page-header
- https://ui.nuxt.com/docs/components/page-body
- https://ui.nuxt.com/docs/components/page-card
- https://ui.nuxt.com/docs/components/page-grid
- https://ui.nuxt.com/docs/components/page-section
- https://ui.nuxt.com/docs/components/page-hero
- https://ui.nuxt.com/docs/components/page-cta
- https://ui.nuxt.com/docs/components/pricing-plan
- https://ui.nuxt.com/docs/components/pricing-plans
- https://ui.nuxt.com/docs/components/blog-post
- https://ui.nuxt.com/docs/components/blog-posts
- https://ui.nuxt.com/docs/components/changelog-versions
- https://ui.nuxt.com/docs/components/auth-form
-->
