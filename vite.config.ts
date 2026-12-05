import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cloudflare } from '@cloudflare/vite-plugin';

const isVercel = Boolean(process.env.VERCEL);

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(isVercel ? [] : [cloudflare()])],
  test: {
    environment: 'node',
    globals: false,
  },
});
