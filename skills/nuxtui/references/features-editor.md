---
name: nuxtui-features-editor
description: Rich text editing with Nuxt UI Editor (TipTap) — content types, toolbars, suggestion/mention/emoji menus, drag handle.
---

# Editor (TipTap)

`UEditor` is a TipTap-based rich text editor supporting JSON, HTML and Markdown.

```vue
<script setup lang="ts">
const value = ref('# Hello\n\nStart writing…')
</script>

<template>
  <UEditor v-model="value" content-type="markdown" placeholder="Write something…" class="min-h-64" />
</template>
```

- `v-model` type infers the format: string → `html`, object → `json`. Force with `content-type="markdown" | "html" | "json"`.
- `placeholder` (string or TipTap options with `mode: 'firstLine' | 'everyLine'`).
- Built-in extensions: `StarterKit` (bold/italic/headings/lists/history), `Image`, `Mention`, `Markdown` (when markdown), `Placeholder`. Configure via `starter-kit`, `image`, `mention`, `markdown` props or extend with `:extensions="[Emoji, TextAlign.configure({ types: ['heading', 'paragraph'] })]"`.
- `starter-kit="false"` gives a plain-text editor (paragraph/text/history only).
- `handlers` overrides or extends the default item handlers shared with toolbar/menus.
- Default slot exposes `{ editor }` (the TipTap instance) — required for toolbar/menus.

`taskList` and `textAlign` handlers require installing their TipTap extensions; they are not part of the default kit.

## Toolbar

```vue
<UEditor v-slot="{ editor }" v-model="value" content-type="markdown">
  <UEditorToolbar :editor="editor" :items="items" layout="fixed" />
  <UEditorToolbar :editor="editor" :items="bubbleItems" layout="bubble" />
</UEditor>
```

```ts
const items: EditorToolbarItem[] = [
  { kind: 'mark', mark: 'bold', icon: 'i-lucide-bold' },
  { kind: 'mark', mark: 'italic', icon: 'i-lucide-italic' },
  { kind: 'heading', level: 1, icon: 'i-lucide-heading-1' },
  { kind: 'heading', level: 2, icon: 'i-lucide-heading-2' },
  { kind: 'bulletList', icon: 'i-lucide-list' },
  { kind: 'orderedList', icon: 'i-lucide-list-ordered' },
  { kind: 'blockquote', icon: 'i-lucide-quote' },
  { kind: 'link', icon: 'i-lucide-link' }
]
```

- `layout`: `fixed` (always visible) | `bubble` (on selection) | `floating` (on empty line).
- Items extend `ButtonProps` (`color`, `variant`, `size`, `activeColor`, `activeVariant`, `icon`, `label`, `tooltip`, `disabled`, `loading`, `slot`, `onClick`) plus `kind`.
- Must be rendered inside `UEditor`'s default slot.

## Menus

All are rendered inside `UEditor` and open on a trigger character:

| Component | Trigger | Props |
|---|---|---|
| `UEditorSuggestionMenu` | `/` | `items`, `char`, `options` |
| `UEditorMentionMenu` | `@` | `items`, `char`, `options` |
| `UEditorEmojiMenu` | `:` | `items`, `char`, `options` |

Menu items take `kind` (same handler names as the toolbar), `label`, `icon`, `description`, `children`, `onSelect`.

## Drag handle

`UEditorDragHandle` reorders/selects blocks (TipTap drag-handle extension); extends `UButton`, so `icon`, `color`, `variant` work. Render it inside `UEditor`.

## Handlers

Default handler `kind`s: `mark` (needs `mark`), `textAlign` (needs `align`), `heading` (needs `level`), `link`, `image`, `blockquote`, `bulletList`, `orderedList`, `taskList`, `codeBlock`, `horizontalRule`, `paragraph`, `undo`, `redo`, `clearFormatting`, `duplicate`, `delete`, `moveUp`, `moveDown`, `suggestion`, `mention`, `emoji`.

Custom handlers are functions receiving the editor and item; pass them via `:handlers` on `UEditor` to reuse in every toolbar/menu. `editor` (TipTap) is available from the default slot for anything else (`editor.chain().focus()…`).

## Gotchas

- Prosemirror duplicate-instance errors → add `vite.optimizeDeps.include` entries: `'@nuxt/ui > prosemirror-state'`, `-transform`, `-model`, `-view`, `-gapcursor`.
- The editor is contenteditable: give it height via `class`/`ui` (e.g. `class="min-h-64"`) rather than relying on content.
- `UEditor` has no theme prose styling — wrap rendered output elsewhere in prose components if you need consistent typography.

<!--
Source references:
- https://ui.nuxt.com/docs/components/editor
- https://ui.nuxt.com/docs/components/editor-toolbar
- https://ui.nuxt.com/docs/components/editor-drag-handle
- https://ui.nuxt.com/docs/components/editor-suggestion-menu
- https://ui.nuxt.com/docs/components/editor-mention-menu
- https://ui.nuxt.com/docs/components/editor-emoji-menu
-->
