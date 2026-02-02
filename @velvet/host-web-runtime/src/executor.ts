import type { QuickJSContext, QuickJSRuntime } from "quickjs-emscripten"
import { registerHostBindings } from "./bindings"
import { QuickJSEventDispatcher } from "./events"
import { getQuickJSModule } from "./module"
import { fetchScript } from "./cache"

/**
 * QuickJS Executor for SolidJS components with binary command buffer
 */
export class SolidJSExecutor implements Disposable {
  private runtime: QuickJSRuntime | null = null
  private context: QuickJSContext | null = null
  private commandBuffers: Uint8Array[] = []
  private eventDispatcher = new QuickJSEventDispatcher()

  async initialize() {
    console.debug("[QuickJS] Initializing runtime...")
    const QuickJS = await getQuickJSModule()
    this.runtime = QuickJS.newRuntime()
    this.context = this.runtime.newContext()
    this.registerBindings()
    console.debug("[QuickJS] Runtime initialized")
  }

  private registerBindings() {
    if (!this.context) return
    
    registerHostBindings(
      this.context,
      (...args) => console.log("[QuickJS]", ...args),
      (buffer) => this.commandBuffers.push(buffer)
    )
  }

  async execute(code: string): Promise<void> {
    if (!this.context) throw new Error("QuickJS context not initialized")

    this.commandBuffers = []
    
    using result = this.context.evalCode(code)
    
    if (result.error) {
      using errorHandle = result.error
      const error = this.context.dump(errorHandle)
      throw new Error(`QuickJS execution error: ${JSON.stringify(error)}`)
    }

    if (this.runtime) {
      using jobResult = this.runtime.executePendingJobs()
      if (jobResult.error) {
        using errorHandle = jobResult.error
        const error = this.context.dump(errorHandle)
        throw new Error(`QuickJS async execution error: ${JSON.stringify(error)}`)
      }
    }
  }

  /**
   * Helper to fetch a script from a URL and execute it.
   * Uses internal caching to prevent duplicate network requests.
   */
  async executeFromURL(url: string): Promise<void> {
    const code = await fetchScript(url)
    return this.execute(code)
  }

  async dispatchEvent(nodeId: number, eventName: string): Promise<void> {
   await this.eventDispatcher.dispatch(this.context, nodeId, eventName)
  }

  getCommandBuffers(): Uint8Array[] {
    return this.commandBuffers
  }

  clearCommandBuffers(): void {
    this.commandBuffers = []
  }

  [Symbol.dispose]() {
    console.debug("[QuickJS] Disposing runtime...")
    this.context?.dispose()
    this.runtime?.dispose()
    this.context = null
    this.runtime = null
    this.commandBuffers = []
  }

  // Alias for existing code compat
  dispose() {
    this[Symbol.dispose]()
  }
}

