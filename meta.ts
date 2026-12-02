/**
 * Repositories to clone into `sources/` (git-ignored, see `scripts/cli.ts`) and generate skills from
 */
export const sources = {
  vue: 'https://github.com/vuejs/docs',
  nuxt: 'https://github.com/nuxt/nuxt',
  nuxtui: 'https://github.com/nuxt/ui',
  vite: 'https://github.com/vitejs/vite',
  pnpm: 'https://github.com/pnpm/pnpm.io',
  vitest: 'https://github.com/vitest-dev/vitest',
  vitepress: 'https://github.com/vuejs/vitepress',
  nitro: 'https://github.com/nitrojs/nitro',
}

/**
 * Hand-written skills with Anthony Fu's preferences/tastes/recommendations
 */
export const manual = [
  'commit',
  'fork-skill',
  'pull',
  'query',
  'spec-archive',
  'spec-baseline',
  'spec-design',
  'spec-init',
  'spec-verify',
  'spec-write',
  'upgrade-deps',
]
