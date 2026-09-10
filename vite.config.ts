import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // Nenhuma chave de IA é injetada no bundle do navegador.
    __APP_COMMIT_SHA__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_COMMIT_SHA || 'dev'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: ['terminal.local'],
    proxy: { '/api': 'http://127.0.0.1:8000' },
    hmr: process.env.DISABLE_HMR !== 'true',
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: true,
    emptyOutDir: true,
    chunkSizeWarningLimit: 950,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/data/inssQuestionBank')) return 'question-bank';
          if (id.includes('/src/data/inssStudyContent')) return 'study-content';
          if (id.includes('node_modules/recharts')) return 'charts';
          if (id.includes('node_modules/jspdf') || id.includes('node_modules/html2canvas')) return 'pdf-tools';
          if (id.includes('node_modules/motion')) return 'motion';
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'react-vendor';
          return undefined;
        },
      },
    },
  },
});
