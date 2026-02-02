import { UnifiedCommandOp, type Command } from '@velvet/protocol'
import { DOMNodeRegistry } from './registry'

export type EventHandler = (nodeId: number, eventType: string) => void

export class DOMRenderer {
  private registry: DOMNodeRegistry

  constructor(registry: DOMNodeRegistry) {
    this.registry = registry
  }

  execute(commands: Command[], root: HTMLElement, onEvent?: EventHandler) {
    for (const cmd of commands) {
      this.processCommand(cmd, root, onEvent)
    }
  }

  private processCommand(cmd: Command, root: HTMLElement, onEvent?: EventHandler) {
    switch (cmd.op) {
      case UnifiedCommandOp.CREATE_NODE: {
        const { nodeId, tag } = cmd.data
        this.registry.createNode(nodeId, tag)
        break
      }

      case UnifiedCommandOp.SET_TEXT: {
        const { nodeId, text } = cmd.data
        const node = this.registry.getNode(nodeId)
        if (node) {
          node.textContent = text
        }
        break
      }

      case UnifiedCommandOp.SET_ATTRIBUTE: {
        const { nodeId, key, value } = cmd.data
        const node = this.registry.getNode(nodeId)
        if (node) {
          node.setAttribute(key, value)
        }
        break
      }

      case UnifiedCommandOp.SET_STYLE: {
        const { nodeId, key, value } = cmd.data
        const node = this.registry.getNode(nodeId)
        if (node) {
          (node.style as any)[key] = value
        }
        break
      }

      case UnifiedCommandOp.APPEND_CHILD: {
        const { parentId, childId } = cmd.data
        const parent = this.registry.getNode(parentId)
        const child = this.registry.getNode(childId)
        if (parent && child) {
          parent.appendChild(child)
        }
        break
      }

      case UnifiedCommandOp.SET_ROOT: {
        const { nodeId } = cmd.data
        const node = this.registry.getNode(nodeId)
        if (node) {
          root.appendChild(node)
        }
        break
      }

      case UnifiedCommandOp.ADD_LISTENER: {
        const { nodeId, event } = cmd.data
        if (onEvent) {
          const handler = () => onEvent(nodeId, event)
          this.registry.addListener(nodeId, event, handler)
        }
        break
      }

      case UnifiedCommandOp.REMOVE_NODE: {
        const { nodeId } = cmd.data
        this.registry.removeNode(nodeId)
        break
      }
    }
  }
}
