const path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const OUT = process.env.MOCKUP_OUT || path.join(ROOT, '.mockup');
require('esbuild').build({
  entryPoints: [path.join(__dirname, 'entry.tsx')],
  bundle: true, minify: true, format: 'iife', outfile: path.join(OUT, 'islands.js'),
  jsx: 'automatic', tsconfig: path.join(ROOT, 'tsconfig.json'),
  nodePaths: [path.join(ROOT, 'node_modules')],
  alias: { 'next/link': path.join(__dirname, 'shim-link.tsx'), 'next/navigation': path.join(__dirname, 'shim-nav.ts'), '@': path.join(ROOT, 'src') },
  define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_BACKEND': '"off"', 'process.env.NEXT_PUBLIC_SUPABASE_URL': '""', 'process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY': '""' },
  logLevel: 'warning',
}).then(() => console.log('islands built', require('fs').statSync(path.join(OUT, 'islands.js')).size));
