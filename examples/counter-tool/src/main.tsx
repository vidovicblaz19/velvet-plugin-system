// ============================================================================
// Application Entry Point and Initialization
// ============================================================================

import { BinaryCommandWriter, flushCommands, VDOMNode, initRenderer, render, setRoot } from "@velvet/solid-sdk";
import { Counter } from "./app";

declare function log(...args: any[]): void;

async function main() {
  try {
    // Initialize the binary command writer and renderer
    const writer = new BinaryCommandWriter();
    initRenderer(writer);

    // Render the app into the root node
    const rootNode = new VDOMNode("div");
    render(() => <Counter />, rootNode);
    setRoot(rootNode);

    // Send all accumulated commands to host
    await flushCommands();
    log("Counter app initialized!");
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    log("ERROR:", errorMsg);
  }
}

// Expose functions to global scope for host to call
if (typeof globalThis !== "undefined") {
  (globalThis as any).__alloy_init_app = main;
}

// Auto-initialize on module load
main();