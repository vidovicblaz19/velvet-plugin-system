import type { QuickJSContext } from "quickjs-emscripten"
import { BINDING_FLUSH } from "@velvet/protocol"

export function registerHostBindings(
  ctx: QuickJSContext, 
  onLog: (...args: any[]) => void,
  onFlush: (buffer: Uint8Array) => void
) {
    if (!ctx) return

    // ------------
    // console.log & log
    // ------------
    
    // Create the log function once
    using logHandle = ctx.newFunction("log", (...args) => {
      const nativeArgs = args.map((arg) => {
        try {
          return ctx.dump(arg)
        } catch (e) {
             // Fallback for non-serializable objects (like functions or cyclical structures)
             return "[QuickJS Object]" 
        }
      })
      onLog(...nativeArgs)
    })

    // Expose as global `log`
    ctx.setProp(ctx.global, "log", logHandle)

    // Expose as `console.log` etc
    using consoleHandle = ctx.newObject()
    ctx.setProp(consoleHandle, "log", logHandle)
    ctx.setProp(consoleHandle, "info", logHandle)
    ctx.setProp(consoleHandle, "warn", logHandle)
    ctx.setProp(consoleHandle, "error", logHandle)
    ctx.setProp(ctx.global, "console", consoleHandle)
    
    // Polyfill window/globalThis
    ctx.setProp(ctx.global, "window", ctx.global)
    ctx.setProp(ctx.global, "globalThis", ctx.global)

    // ------------------------
    // __bridge_flush_commands
    // ------------------------
    using flushHandle = ctx.newFunction(BINDING_FLUSH, (bufferHandle) => {
      try {
        const buffer = ctx.dump(bufferHandle)
        if (buffer instanceof Uint8Array) {
          console.debug(`[QuickJS] Flushing ${buffer.byteLength} bytes from guest`)
          onFlush(buffer)
        } else if (typeof buffer === 'object' && buffer !== null) {
          const arr = new Uint8Array(Object.values(buffer as any))
          console.debug(`[QuickJS] Flushing ${arr.byteLength} bytes from guest (converted)`)
          onFlush(arr)
        }
      } catch (e) {
        console.error('[QuickJS] Failed to flush commands:', e)
      }
    })
    ctx.setProp(ctx.global, BINDING_FLUSH, flushHandle)
}

