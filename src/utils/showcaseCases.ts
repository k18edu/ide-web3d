import type { WorkspaceFile, WorkspaceFolder } from '../types/workspace'
import { fileTypeFromPath } from './workspacePath'

/** Local static Showcase case sources shipped in public/showcase/case-sources/. */
const caseSourcesBase = `${import.meta.env.BASE_URL}showcase/case-sources/`

export type ShowcaseCaseIndexEntry = {
  id: string
  label: string
  category: string
  runtime: string
  fileCount: number
  assetCount: number
  bytes: number
  hasHtml: boolean
  hasTsx: boolean
  previewKind: 'html' | 'component'
}

export type ShowcaseCaseIndex = {
  schemaVersion: number
  generatedAt: string
  total: number
  cases: readonly ShowcaseCaseIndexEntry[]
}

export type ShowcaseCaseFile = {
  path: string
  code?: string
  bytes?: number
  mimeType?: string
  lines?: number
}

export type ShowcaseCaseSource = {
  id: string
  exportName?: string
  runtime?: string
  sharedFilePaths: readonly string[]
  sharedFiles: readonly ShowcaseCaseFile[]
  files: readonly ShowcaseCaseFile[]
  assets: readonly ShowcaseCaseFile[]
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${caseSourcesBase}${path}`)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return (await response.json()) as T
}

export function loadShowcaseCaseIndex(): Promise<ShowcaseCaseIndex> {
  return fetchJson<ShowcaseCaseIndex>('index.json')
}

export function loadShowcaseCaseSource(id: string): Promise<ShowcaseCaseSource> {
  return fetchJson<ShowcaseCaseSource>(`${encodeURIComponent(id)}.json`)
}

function workspacePath(path: string) {
  return path.replace(/^public\/showcase\//, '').replace(/^public\//, '')
}

function safeFileId(path: string, index: number) {
  const encoded = path.replace(/[^a-zA-Z0-9._-]/g, '__')
  return encoded.length <= 120 ? encoded : `${encoded.slice(0, 110)}-${index}`
}

/** Convert a local Showcase case into IDE workspace files without any remote URL. */
export async function loadShowcaseCaseWorkspace(id: string): Promise<{
  files: WorkspaceFile[]
  folders: WorkspaceFolder[]
  skippedAssets: number
}> {
  const source = await loadShowcaseCaseSource(id)
  const seen = new Set<string>()
  const files: WorkspaceFile[] = []
  const folderPaths = new Set<string>()
  for (const file of [...source.files, ...source.sharedFiles]) {
    const path = workspacePath(file.path)
    if (seen.has(path) || typeof file.code !== 'string') continue
    seen.add(path)
    const parts = path.split('/')
    parts.slice(0, -1).forEach((_, depth) => folderPaths.add(parts.slice(0, depth + 1).join('/')))
    files.push({
      id: safeFileId(path, files.length),
      name: parts.at(-1) ?? path,
      path,
      type: fileTypeFromPath(path),
      content: file.code,
    })
  }
  const folders: WorkspaceFolder[] = [...folderPaths]
    .sort((left, right) => left.localeCompare(right))
    .map((path, index) => ({ id: `folder-${index}`, name: path.split('/').at(-1) ?? path, path }))
  return { files, folders, skippedAssets: source.assets.length }
}
