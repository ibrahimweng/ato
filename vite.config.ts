import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The 3D viewer (three.js + Spark) is one large chunk, loaded only when someone opens the 3D tab.
  build: { chunkSizeWarningLimit: 3600 },
});
