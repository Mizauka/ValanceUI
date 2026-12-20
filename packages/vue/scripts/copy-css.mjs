import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const coreDistDir = path.resolve(__dirname, '../../valance-ui/dist')
const distDir = path.resolve(__dirname, '../dist')

fs.mkdirSync(distDir, { recursive: true })

for (const file of ['style.css', 'tokens.css', 'base.css', 'prose.css', 'workbench.css']) {
  fs.copyFileSync(path.join(coreDistDir, file), path.join(distDir, file))
}
