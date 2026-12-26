import { defineConfig } from 'vitest/config'

// The core + svg layers are pure (no DOM), so node is enough.
export default defineConfig({
  test: {
    environment: 'node',
    pool: 'forks',
    include: ['src/**/*.test.ts'],
  },
})
