import { defineConfig } from 'vitest/config'

// The core + svg layers are pure (no DOM), so node is enough.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
