import { defineConfig } from 'vitest/config'

// The core + svg layers are pure (no DOM), so node is enough.
export default defineConfig({
  test: {
    environment: 'node',
    // One vm context per worker instead of a fresh one per test file: keeps the
    // per-file isolation but reuses the context across files.
    pool: 'vmThreads',
    include: ['src/**/*.test.ts'],
  },
})
