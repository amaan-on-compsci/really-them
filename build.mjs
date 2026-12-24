// node build.mjs  ->  site/ is the whole website: plain files, no server code
import { build } from 'esbuild'
import fs from 'fs'
await build({ entryPoints: { app: 'src/app.js', scene: 'src/scene.js' }, bundle: true, minify: true, format: 'esm', target: 'es2020', outdir: 'site', legalComments: 'none' })
await build({ entryPoints: ['src/style.css'], minify: true, bundle: true, outfile: 'site/style.css', external: ['*.woff2'] })
fs.copyFileSync('src/index.html', 'site/index.html'); fs.copyFileSync('src/offline.js', 'site/offline.js')
for (const f of ['index.html', 'app.js', 'scene.js', 'style.css']) console.log(f, (fs.statSync('site/' + f).size / 1024).toFixed(0) + ' KB')
