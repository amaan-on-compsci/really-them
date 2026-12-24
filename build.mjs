// node build.mjs  ->  site/ is the whole website: plain files, no server code
import { build } from 'esbuild'
import fs from 'node:fs'; import crypto from 'node:crypto'; import { execSync } from 'node:child_process'
const hash = (x, how = 'hex') => crypto.createHash('sha256').update(x).digest(how), one = async o => (await build({ bundle: true, minify: true, write: false, legalComments: 'none', ...o })).outputFiles[0].text
const js = { format: 'esm', target: 'es2020' }

// Browsers may keep each file for ten minutes, so a new release could reach someone as a new page with old code.
// The words, the styles and the code therefore travel inside index.html as one file, and the scenery's name changes with its contents.
const scene = await one({ entryPoints: ['src/scene.js'], ...js }), sceneFile = `scene.${hash(scene).slice(0, 8)}.js`
const code = (await one({ entryPoints: ['src/app.js'], ...js, define: { SCENE: JSON.stringify(sceneFile) } })).trim().replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')
const style = (await one({ entryPoints: ['src/style.css'], external: ['*.woff2'] })).trim()
const page = fs.readFileSync('src/index.html', 'utf8').replace(/\r\n/g, '\n')
  .replace("script-src 'self'", () => `script-src 'self' 'sha256-${hash(code, 'base64')}'`)
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${style}</style>`)
  .replace('<script type="module" src="app.js"></script>', () => `<script type="module">${code}</script>`)
if (!page.includes('sha256-') || page.includes('"app.js"') || page.includes('"style.css"')) throw new Error('index.html changed shape: the styles or the code were not put in')

// Scenery that was already released stays, for anyone still holding the page before this one. Only this build's own leftovers go.
let released = null; try { released = execSync('git ls-files site', { encoding: 'utf8' }) } catch { /* not a repository: keep everything */ }
if (released !== null) for (const f of fs.readdirSync('site')) if (/^scene\.\w{8}\.js$/.test(f) && f !== sceneFile && !released.includes(f)) fs.unlinkSync('site/' + f)

fs.writeFileSync('site/' + sceneFile, scene); fs.writeFileSync('site/index.html', page)
fs.writeFileSync('site/offline.js', fs.readFileSync('src/offline.js', 'utf8').replace(/\r\n/g, '\n').replace("'VERSION'", `'${hash(page).slice(0, 8)}'`).replace("'SCENE'", `'${sceneFile}'`))
for (const f of ['index.html', sceneFile]) console.log(f, (fs.statSync('site/' + f).size / 1024).toFixed(0) + ' KB')
