import type { WorkspaceFile } from '../types/workspace'
import type { RuntimeBuildResult } from '../services/projectRuntimeClient'
import { parentPath } from './workspacePath'
import { assetDataUrl, isBinaryAsset } from './workspaceAsset'

export type PreviewDiagnostic = {
  level: 'warning' | 'error'
  code:
    | 'noHtml'
    | 'missingStylesheet'
    | 'missingScript'
    | 'missingAsset'
    | 'buildRequired'
    | 'runtimeError'
    | 'networkRequiredFor3D'
  value?: string
}

// Version-pinned CDN URLs: large 3D engines are loaded only when a workspace
// actually references them, never bundled or served from GitHub Pages.
const THREE_VERSION = '0.188.0'
const BABYLON_VERSION = '9.40.0'
const threeCdn = `https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}`
const threeImportMap = {
  imports: {
    three: `${threeCdn}/build/three.module.min.js`,
    'three/addons/': `${threeCdn}/examples/jsm/`,
    [`${threeCdn}/build/three.core.js`]: `${threeCdn}/build/three.core.min.js`,
  },
}
const babylonScript = (name: string) =>
  `https://cdn.jsdelivr.net/npm/${name}@${BABYLON_VERSION}/${name === 'babylonjs' ? 'babylon.js' : name === 'babylonjs-loaders' ? 'babylonjs.loaders.min.js' : 'babylon.gui.min.js'}`
export type WorkspacePreview = { document: string; diagnostics: PreviewDiagnostic[] }
export type PreviewOptions = { allowNetwork?: boolean; runtime?: RuntimeBuildResult; htmlEntryPath?: string }

function resolvePath(input: string, from: string) {
  const base = input.startsWith('/') ? [] : parentPath(from).split('/').filter(Boolean)
  for (const part of input.replace(/^\/+/, '').split('/')) {
    if (!part || part === '.') continue
    if (part === '..') base.pop()
    else base.push(part)
  }
  return base.join('/')
}

function previewBridge() {
  return `<script data-ide-preview-bridge>
const idePreviewSend = (type, payload) => parent.postMessage({ source: 'ide-preview', type, payload }, '*');
const idePreviewFormat = (value) => { try { return typeof value === 'string' ? value : JSON.stringify(value); } catch { return String(value); } };
['log', 'info', 'warn', 'error'].forEach((level) => { const original = console[level]; console[level] = (...args) => { idePreviewSend('console', { level, message: args.map(idePreviewFormat).join(' ') }); original.apply(console, args); }; });
addEventListener('error', (event) => idePreviewSend('runtime-error', { message: event.message, line: event.lineno, column: event.colno }));
addEventListener('unhandledrejection', (event) => idePreviewSend('runtime-error', { message: String(event.reason) }));
let ideInspecting = false;
let ideInspected = null;
const ideSelector = (element) => element.id ? '#' + element.id : element.tagName.toLowerCase() + (element.classList.length ? '.' + [...element.classList].slice(0, 2).join('.') : '');
const ideInspectStyle = document.createElement('style');
ideInspectStyle.textContent = '[data-ide-inspected] { outline: 2px solid #8a6cff !important; outline-offset: 2px; cursor: crosshair !important; }';
document.head.append(ideInspectStyle);
addEventListener('message', (event) => { if (event.source === parent && event.data?.source === 'ide-preview-control' && event.data.type === 'inspect') { ideInspecting = Boolean(event.data.enabled); if (!ideInspecting && ideInspected) { ideInspected.removeAttribute('data-ide-inspected'); ideInspected = null; } } });
document.addEventListener('pointerover', (event) => { if (!ideInspecting || !(event.target instanceof Element)) return; if (ideInspected) ideInspected.removeAttribute('data-ide-inspected'); ideInspected = event.target; ideInspected.setAttribute('data-ide-inspected', ''); }, true);
document.addEventListener('click', (event) => { if (!ideInspecting || !(event.target instanceof Element)) return; event.preventDefault(); event.stopImmediatePropagation(); const target = event.target; const box = target.getBoundingClientRect(); idePreviewSend('inspect', { selector: ideSelector(target), tag: target.tagName.toLowerCase(), id: target.id, classes: [...target.classList].join(' '), text: (target.textContent || '').trim().slice(0, 140), width: Math.round(box.width), height: Math.round(box.height) }); }, true);
document.addEventListener('contextmenu', (event) => { if (!event.defaultPrevented) event.preventDefault(); });
</script>`
}

function isExternalUrl(value: string) {
  return /^(?:https?:)?\/\//i.test(value)
}

function inlineAssetUrls(content: string, from: string, files: WorkspaceFile[]) {
  return content.replace(/url\(\s*(['"]?)([^'"\s)]+)\1\s*\)/gi, (match, quote: string, source: string) => {
    if (source.startsWith('data:') || source.startsWith('#') || isExternalUrl(source)) return match
    const file = files.find((item) => item.path === resolvePath(source, from))
    return file && isBinaryAsset(file) ? `url(${quote}${assetDataUrl(file)}${quote})` : match
  })
}

/**
 * Inspect only the preview entry and the local scripts it actually loads, so
 * unrelated 3D snippets elsewhere in the workspace never trigger CDN downloads.
 */
export function detect3dEngines(files: WorkspaceFile[], htmlEntryPath?: string) {
  const html =
    (htmlEntryPath ? files.find((file) => file.path === htmlEntryPath) : undefined) ??
    files.find((file) => file.path.toLowerCase() === 'index.html') ??
    files.find((file) => file.type === 'html')
  const sources = html ? [html.content] : []
  if (html) {
    for (const [, src] of html.content.matchAll(/<script[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
      if (isExternalUrl(src)) continue
      const script = files.find((item) => item.path === resolvePath(src, html.path) && item.type !== 'asset')
      if (script) sources.push(script.content)
    }
  } else {
    for (const file of files) {
      if (file.type !== 'asset') sources.push(file.content)
    }
  }
  let three = false
  let babylon = false
  let babylonLoaders = false
  let babylonGui = false
  for (const content of sources) {
    if (/from\s*['"]three(?:\/|['"])|<script[^>]*type=["']importmap["'][\s\S]{0,800}["']three["']/i.test(content))
      three = true
    if (/\bBABYLON\.|from\s*['"]@babylonjs\//.test(content)) {
      babylon = true
      if (/\bSceneLoader\b|\.(?:glb|gltf)\b/i.test(content)) babylonLoaders = true
      if (/\bBABYLON\.GUI\b|AdvancedDynamicTexture/i.test(content)) babylonGui = true
    }
  }
  return { three, babylon, babylonLoaders, babylonGui }
}

function inject3dCdn(document: Document, csp: HTMLMetaElement, engines: ReturnType<typeof detect3dEngines>) {
  if (engines.three) {
    const existingMap = document.querySelector('script[type="importmap"]')
    if (!existingMap) {
      const importMap = document.createElement('script')
      importMap.type = 'importmap'
      importMap.textContent = JSON.stringify(threeImportMap)
      csp.insertAdjacentElement('afterend', importMap)
    } else {
      // Prefer minified core files even when the workspace ships its own import map.
      try {
        const parsed = JSON.parse(existingMap.textContent ?? '{}') as { imports?: Record<string, string> }
        const imports = parsed.imports
        if (imports && typeof imports.three === 'string' && imports.three.includes('/three.module.js')) {
          imports.three = imports.three.replace('/three.module.js', '/three.module.min.js')
          const base = imports.three.slice(0, imports.three.lastIndexOf('/'))
          imports[`${base}/three.core.js`] = `${base}/three.core.min.js`
          existingMap.textContent = JSON.stringify(parsed)
        }
      } catch {
        // Keep the user's import map untouched if it is not valid JSON.
      }
    }
  }
  if (engines.babylon) {
    const scriptName = (url: string) => (url.split('/').pop() ?? '').replace(/\.min\.js$/i, '.js').toLowerCase()
    const existingScripts = new Set(
      [...document.querySelectorAll('script[src]')].map((item) => scriptName(item.getAttribute('src') ?? '')),
    )
    const urls = [babylonScript('babylonjs')]
    if (engines.babylonLoaders) urls.push(babylonScript('babylonjs-loaders'))
    if (engines.babylonGui) urls.push(babylonScript('babylonjs-gui'))
    for (const src of urls) {
      if (existingScripts.has(scriptName(src))) continue
      const script = document.createElement('script')
      script.src = src
      script.defer = true
      document.head.append(script)
    }
  }
}

/**
 * Plain HTML workspaces with local JS files are inlined by buildWorkspacePreview
 * directly; skipping the esbuild worker avoids a 14 MB compiler download and
 * double execution for these projects (e.g. CDN-based 3D course examples).
 */
export function needsRuntimeBuild(files: WorkspaceFile[], htmlEntryPath?: string): boolean {
  const html =
    (htmlEntryPath ? files.find((file) => file.path === htmlEntryPath) : undefined) ??
    files.find((file) => file.path.toLowerCase() === 'index.html') ??
    files.find((file) => file.type === 'html')
  if (!html) return true
  const scripts = [...html.content.matchAll(/<script[^>]+src=["']([^"']+)["'][^>]*>/gi)].map((match) => match[1])
  for (const source of scripts) {
    if (isExternalUrl(source)) continue
    const file = files.find((item) => item.path === resolvePath(source, html.path))
    if (!file || file.type === 'asset') continue
    if (/\.(tsx|ts|jsx)$/i.test(file.path)) return true
  }
  return false
}

export function buildWorkspacePreview(
  files: WorkspaceFile[],
  { allowNetwork = false, runtime, htmlEntryPath }: PreviewOptions = {},
): WorkspacePreview {
  const diagnostics: PreviewDiagnostic[] =
    runtime?.diagnostics.map((value) => ({ level: 'error', code: 'runtimeError', value })) ?? []
  const htmlFile =
    (htmlEntryPath ? files.find((file) => file.path === htmlEntryPath && file.type === 'html') : undefined) ??
    files.find((file) => file.path.toLowerCase() === 'index.html') ??
    files.find((file) => file.type === 'html')
  const styles = files.filter((file) => file.path.toLowerCase().endsWith('.css'))
  if (!htmlFile) {
    if (runtime?.javascript) {
      const css = runtime.css ? `<style>${runtime.css}</style>` : ''
      return {
        document: `<!doctype html><html><head>${css}</head><body><div id="root"></div><script type="module">${runtime.javascript}</script>${previewBridge()}</body></html>`,
        diagnostics,
      }
    }
    diagnostics.push({ level: 'warning', code: 'noHtml' })
    return {
      document: `<!doctype html><html><body><main data-ide-empty-preview></main>${previewBridge()}</body></html>`,
      diagnostics,
    }
  }

  const document = new DOMParser().parseFromString(htmlFile.content, 'text/html')
  const injected = new Set<string>()
  document.querySelectorAll('link[rel~="stylesheet"][href]').forEach((link) => {
    const path = resolvePath(link.getAttribute('href') ?? '', htmlFile.path)
    const style = styles.find((file) => file.path === path)
    if (!style) {
      if (!allowNetwork)
        diagnostics.push({ level: 'warning', code: 'missingStylesheet', value: link.getAttribute('href') ?? '' })
      return
    }
    const element = document.createElement('style')
    element.textContent = inlineAssetUrls(style.content, style.path, files)
    injected.add(style.path)
    link.replaceWith(element)
  })
  styles
    .filter((style) => !injected.has(style.path))
    .forEach((style) => {
      const element = document.createElement('style')
      element.textContent = inlineAssetUrls(style.content, style.path, files)
      document.head.append(element)
    })

  document.querySelectorAll('script[src]').forEach((script) => {
    const source = script.getAttribute('src') ?? ''
    const path = resolvePath(source, htmlFile.path)
    const file = files.find((item) => item.path === path)
    if (!file) {
      if (!allowNetwork) {
        diagnostics.push({ level: 'warning', code: 'missingScript', value: source })
        script.remove()
      }
      return
    }
    if (runtime?.javascript && runtime.entryPath === path) {
      script.removeAttribute('src')
      script.setAttribute('data-ide-runtime', 'true')
      script.textContent = runtime.javascript
      return
    }
    if (/\.(tsx|ts|jsx)$/i.test(file.path)) {
      diagnostics.push({ level: 'warning', code: 'buildRequired', value: source })
      script.remove()
      return
    }
    script.removeAttribute('src')
    if (script.getAttribute('type') !== 'module' && /^\s*(?:import|export)\s/m.test(file.content))
      script.setAttribute('type', 'module')
    script.textContent = file.content
  })
  document
    .querySelectorAll('img[src], audio[src], video[src], source[src], track[src], link[rel~="icon"][href]')
    .forEach((element) => {
      const attribute = element.hasAttribute('href') ? 'href' : 'src'
      const source = element.getAttribute(attribute) ?? ''
      if (!source || source.startsWith('data:') || source.startsWith('#') || (isExternalUrl(source) && allowNetwork))
        return
      const file = files.find((item) => item.path === resolvePath(source, htmlFile.path))
      if (file && isBinaryAsset(file)) {
        element.setAttribute(attribute, assetDataUrl(file)!)
        return
      }
      if (!allowNetwork) {
        diagnostics.push({ level: 'warning', code: 'missingAsset', value: source })
        element.removeAttribute(attribute)
      }
    })
  if (runtime?.javascript && !document.querySelector('script[data-ide-runtime]')) {
    const script = document.createElement('script')
    script.type = 'module'
    script.dataset.ideRuntime = 'true'
    script.textContent = runtime.javascript
    document.body.append(script)
  }
  if (runtime?.css) {
    const style = document.createElement('style')
    style.dataset.ideRuntime = 'true'
    style.textContent = runtime.css
    document.head.append(style)
  }
  const engines = detect3dEngines(files, htmlEntryPath)
  const uses3d = engines.three || engines.babylon
  if (uses3d && !allowNetwork) diagnostics.push({ level: 'warning', code: 'networkRequiredFor3D' })
  const csp = document.createElement('meta')
  csp.httpEquiv = 'Content-Security-Policy'
  csp.content = allowNetwork
    ? "default-src 'none'; connect-src https:; script-src 'unsafe-inline' https: 'wasm-unsafe-eval'; style-src 'unsafe-inline' https:; img-src data: blob: https:; font-src data: https:; media-src https:; worker-src blob: https:"
    : "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:"
  document.head.prepend(csp)
  if (allowNetwork && uses3d) inject3dCdn(document, csp, engines)
  document.head.insertAdjacentHTML('beforeend', previewBridge())
  return { document: `<!doctype html>\n${document.documentElement.outerHTML}`, diagnostics }
}
