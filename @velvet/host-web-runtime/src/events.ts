import type { QuickJSContext } from "quickjs-emscripten"
import { BINDING_DISPATCH_EVENTS, BinaryEventWriter, EventType, type BinaryEvent } from "@velvet/protocol"

const EVENT_TYPE_MAP = {
  mousemove: EventType.MOUSE_MOVE,
  mousedown: EventType.MOUSE_DOWN,
  mouseup: EventType.MOUSE_UP,
  keydown: EventType.KEY_DOWN,
  keyup: EventType.KEY_UP,
  resize: EventType.WINDOW_RESIZE,
} as const satisfies Record<string, EventType>
type EventName = keyof typeof EVENT_TYPE_MAP

export class QuickJSEventDispatcher {
  private eventWriter = new BinaryEventWriter()

  // ----------------------------------
  // dispatch event to QuickJS sandbox
  // ----------------------------------
  async dispatch(context: QuickJSContext | null, nodeId: number, eventName: string): Promise<void> {
    if (!context) return

    const type = EVENT_TYPE_MAP[eventName as EventName] || EventType.CLICK

    const event: BinaryEvent = {
      type,
      targetId: nodeId,
      data: {} // TODO: Populate event data from DOM event if available
    }

    // Accumulate event in the buffer
    this.eventWriter.writeEvent(event)

    // Flush and send immediately so we can get results back synchronously
    this.flush(context)

    // Offset for one tick to ensure any internal QuickJS/SolidJS async scheduling settles
    // before we try to read command buffers
    await new Promise(resolve => setTimeout(resolve, 0))
  }

  private flush(context: QuickJSContext) {
      if (!context) return

      const buffer = this.eventWriter.flush()
      this.eventWriter.reset()
      
      if (buffer.length === 0) return

      try {
        this.sendBufferToQuickJS(context, buffer)
      } catch(e) {
          console.error('[QuickJS] Binary dispatch failed:', e)
      }
  }

  private sendBufferToQuickJS(ctx: QuickJSContext, buffer: Uint8Array) {
    using processHandle = ctx.getProp(ctx.global, BINDING_DISPATCH_EVENTS)
    
    if (!processHandle.alive) {
      // Only warn once per session ideally, but for now just warn
      console.warn(`[QuickJS] ${BINDING_DISPATCH_EVENTS} not found in sandbox.`)
      return
    }
    
    using arrayBuffer = ctx.newArrayBuffer(buffer.buffer)
    using result = ctx.callFunction(processHandle, ctx.undefined, arrayBuffer)
    
    if (result.error) {
        using errHandle = result.error
        const err = ctx.dump(errHandle)
        console.error("[QuickJS] Error dispatching binary events:", err)    }
  }
}