// Bundles the app into one self-contained HTML file: dist/index.html
import * as esbuild from 'esbuild';
import { writeFileSync, mkdirSync } from 'fs';
const r = await esbuild.build({ entryPoints: ['src/main.jsx'], bundle: true, minify: true, write: false, outdir: 'out', loader: { '.js': 'jsx' }, define: { 'process.env.NODE_ENV': '"production"' }, jsx: 'automatic' });
const js = r.outputFiles.find(f => f.path.endsWith('.js')).text;
const css = r.outputFiles.find(f => f.path.endsWith('.css')).text;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DenialGuard — Phase 4 prototype</title><style>${css}</style></head><body><div id="root"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
console.log('dist/index.html', (js.length + css.length) / 1024 | 0, 'KB');
