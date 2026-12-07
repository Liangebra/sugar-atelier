import { defineConfig } from 'vite';
// One self-contained local module: no runtime chunk graph or CSS dependency.
export default defineConfig({base:'./',build:{cssCodeSplit:false,rollupOptions:{output:{inlineDynamicImports:true}}}});
