import { readAllCommands } from '@velvet/protocol'
import { DOMNodeRegistry } from './registry'
import { DOMRenderer, type EventHandler } from './renderer'

const DEFAULT_CSS = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { 
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    padding: 20px;
  }
  #root { width: 100%; height: 100%; }
`

export interface ThemeVars {
  [key: string]: string;
}

export class BridgeHost implements Disposable {
  private iframe: HTMLIFrameElement | null = null
  private registry: DOMNodeRegistry | null = null
  private renderer: DOMRenderer | null = null
  private themeVars?: ThemeVars

  constructor(iframe: HTMLIFrameElement, themeVars?: ThemeVars) {
    this.iframe = iframe
    this.themeVars = themeVars
    this.setupIframe()
  }

  private setupIframe() {
    if (!this.iframe?.contentWindow) return

    const doc = this.iframe.contentDocument
    if (!doc) return

    // 1. Inject Styles
    if (!doc.head.querySelector('style')) {
      const style = doc.createElement('style')
      style.textContent = DEFAULT_CSS
      doc.head.appendChild(style)
    }

    // 2. Setup Meta tags
    if (!doc.head.querySelector('meta[charset]')) {
      const meta = doc.createElement('meta')
      meta.setAttribute('charset', 'utf-8')
      doc.head.appendChild(meta)
    }

    const viewportMeta = doc.querySelector('meta[name="viewport"]')
    if (!viewportMeta) {
      const meta = doc.createElement('meta')
      meta.name = 'viewport'
      meta.content = 'width=device-width, initial-scale=1'
      doc.head.appendChild(meta)
    }

    // 3. Create Root
    if (!doc.getElementById('root')) {
      const root = doc.createElement('div')
      root.id = 'root'
      doc.body.appendChild(root)
    }

    // 4. Inject CSS Variables from host
    if (this.themeVars && Object.keys(this.themeVars).length > 0) {
      const cssVars = Object.entries(this.themeVars)
        .map(([key, value]) => `${key}: ${value};`)
        .join('\n  ');
      
      const themeStyle = doc.createElement('style')
      themeStyle.setAttribute('data-velvet-theme', 'true')
      themeStyle.textContent = `:root {\n  ${cssVars}\n}`
      doc.head.appendChild(themeStyle)
    }

    // Initialize registry and renderer with the iframe's document
    this.registry = new DOMNodeRegistry(doc)
    this.renderer = new DOMRenderer(this.registry)
  }

  renderCommands(buffers: Uint8Array[], onEvent?: EventHandler) {
    if (!this.iframe?.contentDocument || !this.registry || !this.renderer) return

    const root = this.iframe.contentDocument.getElementById('root')
    if (!root) return

    for (const buffer of buffers) {
      const commands = readAllCommands(buffer.buffer as ArrayBuffer)
      this.renderer.execute(commands, root, onEvent)
    }
  }

  clear() {
    if (!this.iframe?.contentDocument) return
    
    const root = this.iframe.contentDocument.getElementById('root')
    if (root) {
      root.innerHTML = ''
    }
    
    this.registry?.clear()
  }

  [Symbol.dispose]() {
    this.clear()
    this.registry = null
    this.renderer = null
    this.iframe = null
  }

  dispose() {
    this[Symbol.dispose]()
  }
}
