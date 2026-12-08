import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins:[react()],
  // Production builds from this project target Vercel; dev stays unrestricted.
  define:{__VERCEL_DEPLOYMENT__:'true'},
  server:{proxy:{'/api':{target:'http://127.0.0.1:8787',ws:true}}},
});
