---
name: nuxtui-components-chat
description: Nuxt UI AI chat components built on the Vercel AI SDK — ChatMessages, ChatMessage, ChatPrompt, reasoning/tool blocks, attachments, palette.
---

# Chat Components

Purpose-built for AI chat with [Vercel AI SDK](https://ai-sdk.dev/) (`useChat` from `@ai-sdk/vue`). Streaming Markdown comes from `@comark/nuxt` / `@comark/vue`.

```bash
pnpm add ai @ai-sdk/vue @comark/nuxt   # Nuxt (add @comark/nuxt to modules)
```

## Minimal app

```vue
<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'

const input = ref('')
const { messages, status, error, sendMessage, regenerate, stop } = useChat()

function onSubmit() {
  sendMessage({ text: input.value })
  input.value = ''
}
</script>

<template>
  <UChatMessages :messages="messages" :status="status" />

  <UChatPrompt v-model="input" :status="status" :error="error" @submit="onSubmit">
    <UChatPromptSubmit :status="status" @stop="stop()" @reload="regenerate()" />
  </UChatPrompt>
</template>
```

Server: `streamText` + `toUIMessageStream` + `createUIMessageStreamResponse` in a `POST` route. `useChat` handles state, streaming and retries.

## Components

| Component | Role |
|---|---|
| `UChatMessages` | Scrollable list, auto-scroll, loading/streaming indicator |
| `UChatMessage` | One message bubble (avatar, parts, actions) |
| `UChatPrompt` | `<form>` + `UTextarea` for input; Enter submits, Esc blurs |
| `UChatPromptSubmit` | Submit/stop/reload button driven by `status` |
| `UChatReasoning` | Collapsible "thinking" block, auto-opens while streaming |
| `UChatTool` | Collapsible tool invocation with status/output |
| `UChatAttachment` | File chip with upload state and image preview |
| `UChatShimmer` | Shimmer text for streaming placeholders |
| `UChatPalette` | Full chat layout for modals/drawers (messages + pinned prompt) |

## ChatMessages

- `messages`, `status` (`submitted` | `streaming` | `ready` | `error`).
- `should-auto-scroll` (stick to bottom while streaming, default `false`), `should-scroll-to-bottom` (on mount, default `true`), `auto-scroll` (floating jump-to-latest button).
- `user` / `assistant` props set defaults for all messages (`side`, `variant`, `icon`, `avatar`, `actions`, `ui`).
- `compact` (auto inside `UChatPalette`), `footer` slot for a sticky prompt, `#part` slot for custom part rendering.

## ChatMessage

Extends AI SDK `UIMessage`, so `role`, `parts` and metadata pass through. Presentation props: `icon`, `avatar`, `variant` (`naked` default, `soft`, `outline`…), `color` (default `neutral`), `side` (`left`/`right`), `actions: ButtonProps[]` (label becomes tooltip + aria-label), `compact`.

`#part` slot drives rich content per part type:

```vue
<template #part="{ part, message, streaming }">
  <UChatReasoning v-if="isReasoningUIPart(part)" :text="part.text" :streaming="isPartStreaming(part, streaming)" />
  <UChatTool v-else-if="isToolUIPart(part)" :text="getToolName(part)" :streaming="isToolStreaming(part, streaming)" :error="part.state === 'output-error'" />
  <Markdown v-else-if="isTextUIPart(part) && message.role === 'assistant'" :value="part.text" :streaming="isPartStreaming(part, streaming)" class="*:first:mt-0 *:last:mb-0" />
</template>
```

`isReasoningUIPart`, `isToolUIPart`, `isTextUIPart`, `getToolName` come from `ai`; `isPartStreaming` / `isToolStreaming` from `@nuxt/ui/utils/ai`.

## ChatPrompt / ChatPromptSubmit

- `v-model` is the text; `status` blocks submitting while streaming (queue with `v-model:queue`).
- `submit-on-enter` (default `true`; `false` → Ctrl/⌘+Enter submits, Enter = newline).
- Also accepts Textarea props (`rows`, `autoresize`, `maxrows`, `placeholder`, `disabled`) and `accept` / `multiple` with `v-model:files` for attachments.
- `error` renders an inline error and retry.
- `UChatPromptSubmit` renders submit / stop / reload based on `status`, emitting `@stop` and `@reload`.

## Reasoning & tools

```vue
<UChatReasoning :text="part.text" :streaming="isPartStreaming(part, streaming)" />

<UChatTool :text="getToolName(part)" :streaming="isToolStreaming(part, streaming)">
  <template v-if="part.state === 'output-available'" #default>
    <pre>{{ part.output }}</pre>
  </template>
</UChatTool>
```

Put the `v-if` on the **slot** (not inside it) — a provided but empty slot still makes the block collapsible.

## ChatPalette

```vue
<UModal v-model:open="open" :ui="{ content: 'p-0' }">
  <UChatPalette>
    <UChatMessages :messages="messages" :status="status" compact />
    <template #prompt>
      <UChatPrompt v-model="input" :status="status" @submit="onSubmit" />
    </template>
  </UChatPalette>
</UModal>
```

Handles the message scroll area and a fixed prompt area; `compact` styling is applied automatically.

## Notes

- Render assistant text with a streaming Markdown renderer (`@comark/*`); plain `v-html` flickers and re-parses on each token.
- Keep `status` wired to both `UChatMessages` and `UChatPrompt` — without it Enter can fire a second request mid-stream.
- Enable `prose` (Nuxt: automatic with `@nuxt/content`/`@comark/nuxt`; Vue: `ui({ prose: true })`) so streamed Markdown is styled.

<!--
Source references:
- https://ui.nuxt.com/docs/components/chat
- https://ui.nuxt.com/docs/components/chat-messages
- https://ui.nuxt.com/docs/components/chat-message
- https://ui.nuxt.com/docs/components/chat-prompt
- https://ui.nuxt.com/docs/components/chat-prompt-submit
- https://ui.nuxt.com/docs/components/chat-reasoning
- https://ui.nuxt.com/docs/components/chat-tool
- https://ui.nuxt.com/docs/components/chat-attachment
- https://ui.nuxt.com/docs/components/chat-palette
-->
