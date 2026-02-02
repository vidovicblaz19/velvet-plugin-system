export class DOMNodeRegistry {
  private nodes = new Map<number, HTMLElement>()
  private eventHandlers = new Map<number, Map<string, EventListener>>()
  private doc: Document

  constructor(doc: Document = document) {
    this.doc = doc
  }

  createNode(id: number, tag: string): HTMLElement {
    const element = this.doc.createElement(tag)
    this.nodes.set(id, element)
    return element
  }

  getNode(id: number): HTMLElement | undefined {
    return this.nodes.get(id)
  }

  removeNode(id: number): void {
    const node = this.nodes.get(id)
    if (node && node.parentNode) {
      node.parentNode.removeChild(node)
    }
    this.nodes.delete(id)
    this.eventHandlers.delete(id)
  }

  addListener(id: number, event: string, handler: EventListener): void {
    const node = this.nodes.get(id)
    if (!node) return

    if (!this.eventHandlers.has(id)) {
      this.eventHandlers.set(id, new Map())
    }

    const handlers = this.eventHandlers.get(id)!
    handlers.set(event, handler)
    node.addEventListener(event, handler)
  }

  clear(): void {
    // Remove all event listeners
    for (const [id, handlers] of this.eventHandlers.entries()) {
      const node = this.nodes.get(id)
      if (node) {
        for (const [event, handler] of handlers.entries()) {
          node.removeEventListener(event, handler)
        }
      }
    }
    
    this.nodes.clear()
    this.eventHandlers.clear()
  }
}
