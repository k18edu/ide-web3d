// Regenerate public/course/catalog.json from the markdown lessons.
// Usage: node scripts/build-course-catalog.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const publicDir = join(import.meta.dirname, '..', 'public')
const courseDir = join(publicDir, 'course')

const levelDefs = [
  {
    dir: '01-primary',
    id: 'primary',
    shortTitle: '初级',
    title: '初级课程 · Web3D 动效入门',
    summary: '零基础入门：会写会改',
  },
  {
    dir: '02-middle',
    id: 'middle',
    shortTitle: '中级',
    title: '中级课程 · Three.js 与 WebGL 组件实战',
    summary: '工程实战：能独立复刻商业组件',
  },
  {
    dir: '03-high',
    id: 'high',
    shortTitle: '高级',
    title: '高级课程 · 商业级 Web3D 架构',
    summary: '商业级架构：能搭同类产品',
  },
]

function readTableMeta(dir) {
  const meta = new Map()
  let text = ''
  try {
    text = readFileSync(join(courseDir, dir, 'README.md'), 'utf8')
  } catch {
    return meta
  }
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+)\|\s*([^|]+)\|/)
    if (!match) continue
    const number = Number(match[1])
    if (!meta.has(number)) {
      meta.set(number, { topic: match[2].trim(), summary: match[3].trim() })
    }
  }
  return meta
}

function stripTitlePrefix(title) {
  return title.replace(/^第\s*\d+\s*课\s*[：:]\s*/, '').trim()
}

const levels = levelDefs.map((def) => {
  const tableMeta = readTableMeta(def.dir)
  const files = readdirSync(join(courseDir, def.dir)).filter((name) => name.endsWith('.md') && name !== 'README.md')
  const lessons = files
    .map((name) => {
      const match = name.match(/^第(\d+)课/)
      if (!match) return null
      const number = Number(match[1])
      const source = readFileSync(join(courseDir, def.dir, name), 'utf8')
      const heading = source.match(/^#\s+(.+)$/m)?.[1] ?? ''
      const meta = tableMeta.get(number)
      const title = meta?.topic || stripTitlePrefix(heading) || name.replace(/\.md$/, '')
      return {
        id: `${def.id}-${String(number).padStart(2, '0')}`,
        number,
        title,
        summary: (meta?.summary ?? '').replace(/`/g, ''),
        file: `course/${def.dir}/${name}`,
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.number - b.number)

  return {
    id: def.id,
    shortTitle: def.shortTitle,
    title: def.title,
    summary: def.summary,
    hours: `${lessons.length} 课时 × 45 分钟`,
    lessons,
  }
})

const catalog = { levels }
writeFileSync(join(courseDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
console.log(`Wrote course/catalog.json: ${levels.map((level) => `${level.id}=${level.lessons.length}`).join(', ')}`)
