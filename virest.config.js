import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,        // describe/it/expect sin import (como en Jest)
    environment: 'node',  // para una API Express
  },
})   