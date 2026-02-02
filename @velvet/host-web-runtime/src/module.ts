import { newQuickJSWASMModuleFromVariant, type QuickJSWASMModule } from "quickjs-emscripten"
import variant from "@jitl/quickjs-ng-wasmfile-release-sync"

// Global singleton promise for the WASM module
let quickjsModulePromise: Promise<QuickJSWASMModule> | null = null

export function getQuickJSModule(): Promise<QuickJSWASMModule> {
  if (!quickjsModulePromise) {
    quickjsModulePromise = newQuickJSWASMModuleFromVariant(variant)
  }
  return quickjsModulePromise
}
