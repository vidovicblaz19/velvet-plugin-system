# @velvet/host-web-runtime

QuickJS runtime manager and DOM bridge. Runs sandboxed widget code and renders output to an isolated iframe.

## Why This Approach?

**QuickJS over eval()**: `eval()` shares the same JS context—widgets would access your globals, DOM, and network. QuickJS is a separate JavaScript VM with its own memory and zero host access.

**iframe for rendering**: Widgets can't directly touch the DOM. Commands are decoded and applied to an iframe's DOM by the host, preventing XSS and ensuring isolation.

**Binary communication**: Widgets send binary command buffers instead of making function calls, eliminating any shared object references between sandbox and host.

## Core Components

### `SolidJSExecutor`

Manages QuickJS VM lifecycle:

```typescript
const executor = new SolidJSExecutor();
await executor.initialize();
await executor.executeFromURL('/widget.js');
const buffers = executor.getCommandBuffers();
```

### `BridgeHost`

Renders commands to iframe DOM:

```typescript
const bridge = new BridgeHost(iframeElement);
bridge.renderCommands(buffers, (nodeId, eventType) => {
  executor.dispatchEvent(nodeId, eventType);
});
```

## Usage

```typescript
import { SolidJSExecutor, BridgeHost } from '@velvet/host-web-runtime';

const executor = new SolidJSExecutor();
await executor.initialize();
await executor.executeFromURL('/widget.js');

const iframe = document.querySelector('iframe');
const bridge = new BridgeHost(iframe);
bridge.renderCommands(executor.getCommandBuffers(), (nodeId, evt) => {
  executor.dispatchEvent(nodeId, evt);
});
```

## Potential Improvements

- [ ] **Txiki.js migration**: Better ES6+ support and modern APIs
- [ ] **Worker-based execution**: Run QuickJS in Web Worker for true parallelism
- [ ] **Memory limits**: Enforce memory caps per widget
- [ ] **CPU throttling**: Prevent infinite loops from freezing UI
- [ ] **Sandboxed fetch**: Proxy network requests through controlled API
- [ ] **Multi-widget management**: Run multiple widgets in isolated VMs
- [ ] **Hot reload**: Live code updates without full VM restart

```typescript
import { useWidgetRuntime } from '@velvet/host-web-runtime';

function MyComponent() {
  const { status, commandBuffers, onEvent, onApplied } = useWidgetRuntime('/widget.js');
  
  // status: Current loading/execution status
  // commandBuffers: Binary buffers to render
  // onEvent: Function to call when DOM events occur
  // onApplied: Callback after commands are applied
}
```

#### useVelvet

Complete integration with iframe management:

```typescript
import { useVelvet } from '@velvet/host-web-runtime';

function MyComponent() {
  const { ref, status } = useVelvet('/widget.js');
  
  return (
    <iframe 
      ref={ref}
      style={{ width: '100%', height: '400px' }}
    />
  );
}
```

#### VelvetWidget Component

Ready-to-use React component:

```typescript
import { VelvetWidget } from '@velvet/host-web-runtime';

function App() {
  return (
    <VelvetWidget
      src="/path/to/widget.js"
      style={{ height: '400px' }}
      onStatusChange={(status) => console.log(status)}
    />
  );
}
```

## API Reference

### SolidJSExecutor

#### `initialize()`
Initializes the QuickJS runtime. Must be called before executing code.

```typescript
const executor = new SolidJSExecutor();
await executor.initialize();
```

#### `execute(code: string)`
Executes JavaScript code in the sandbox.

```typescript
await executor.execute(`
  console.log('Hello from sandbox!');
`);
```

#### `executeFromURL(url: string)`
Fetches and executes code from a URL. Uses internal caching.

```typescript
await executor.executeFromURL('/widgets/counter.js');
```

#### `dispatchEvent(nodeId: number, eventName: string)`
Dispatches a DOM event to the sandbox.

```typescript
// User clicked on node with ID 42
await executor.dispatchEvent(42, 'click');
```

#### `getCommandBuffers()`
Returns accumulated command buffers from the sandbox.

```typescript
const buffers = executor.getCommandBuffers();
// buffers: Uint8Array[]
```

#### `clearCommandBuffers()`
Clears the internal command buffer array.

```typescript
executor.clearCommandBuffers();
```

#### `dispose()`
Cleans up the QuickJS runtime. Should be called when done.

```typescript
executor.dispose();
```

### BridgeHost

#### `constructor(iframe: HTMLIFrameElement)`
Creates a new bridge connected to an iframe.

```typescript
const iframe = document.querySelector('#widget-frame');
const bridge = new BridgeHost(iframe);
```

#### `renderCommands(buffers: Uint8Array[], onEvent?: EventHandler)`
Renders binary commands to the iframe DOM.

```typescript
bridge.renderCommands(buffers, (nodeId, eventType) => {
  console.log(`Event ${eventType} on node ${nodeId}`);
});
```

#### `clear()`
Clears all rendered content from the iframe.

```typescript
bridge.clear();
```

#### `dispose()`
Cleans up resources.

```typescript
bridge.dispose();
```

### Event Handler Type

```typescript
type EventHandler = (nodeId: number, eventType: string) => void;
```

## Host Bindings

The executor automatically registers several global functions in the QuickJS sandbox:

### Console Functions

```javascript
// Available in sandbox:
console.log(...args)
console.info(...args)
console.warn(...args)
console.error(...args)
log(...args)  // Shorthand
```

### Global Objects

```javascript
// Available in sandbox:
window
globalThis
```

### Bridge Functions

```javascript
// Automatically injected:
__bridge_flush_commands(buffer: Uint8Array)
__bridge_dispatch_events(buffer: ArrayBuffer)
```

## DOM Rendering

The BridgeHost sets up a clean environment in the iframe:

### Default Styles

```css
* { 
  margin: 0; 
  padding: 0; 
  box-sizing: border-box; 
}

body { 
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  padding: 20px;
}

#root { 
  width: 100%; 
  height: 100%; 
}
```

### DOM Structure

```html
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>/* default styles */</style>
  </head>
  <body>
    <div id="root">
      <!-- Widget content rendered here -->
    </div>
  </body>
</html>
```

## Command Processing

The renderer translates binary commands into actual DOM operations:

```typescript
// CREATE_NODE → document.createElement()
// SET_TEXT → element.textContent = ...
// SET_ATTRIBUTE → element.setAttribute()
// SET_STYLE → element.style[key] = value
// APPEND_CHILD → parent.appendChild(child)
// SET_ROOT → root.appendChild(element)
// ADD_LISTENER → element.addEventListener()
// REMOVE_NODE → parent.removeChild(node)
```

## Event Flow

```
1. User clicks button in iframe
2. BridgeHost captures event via addEventListener
3. Event handler called: onEvent(nodeId, 'click')
4. Host calls executor.dispatchEvent(nodeId, 'click')
5. QuickJSEventDispatcher serializes event to binary
6. Binary buffer sent to sandbox via __bridge_dispatch_events
7. Sandbox processes event, updates state
8. Sandbox generates new commands
9. Commands sent back via __bridge_flush_commands
10. BridgeHost renders updated DOM
```

## Resource Management

Proper cleanup is essential to prevent memory leaks:

```typescript
// Using Symbol.dispose (modern)
using executor = new SolidJSExecutor();
await executor.initialize();
// Automatically disposed at end of scope

// Manual disposal
const executor = new SolidJSExecutor();
try {
  await executor.initialize();
  // ... use executor
} finally {
  executor.dispose();
}
```

## Script Caching

The executor uses a global cache to avoid redundant fetches:

```typescript
// First call: fetches from network
await executor.executeFromURL('/widget.js');

// Second call: uses cached version
await executor.executeFromURL('/widget.js');
```

Cache is shared across all executor instances in the same page.

## Performance Considerations

### QuickJS Initialization

- First initialization: ~50-100ms (WASM loading)
- Subsequent instances: ~10-20ms
- Memory per instance: ~1-2MB

### Command Processing

- Typical render: 100-1000 commands
- Processing: ~1-5ms
- Buffer size: ~5-50KB

### Event Dispatch

- Round-trip time: ~1-2ms
- Async to allow reactive updates to settle
- Batched command flushing

## Dependencies

```json
{
  "dependencies": {
    "quickjs-emscripten": "^0.31.0",
    "@jitl/quickjs-ng-wasmfile-release-sync": "^0.31.0",
    "@velvet/protocol": "file:../protocol"
  }
}
```

## Browser Compatibility

- Chrome/Edge: 90+
- Firefox: 88+
- Safari: 15+
- Requires WebAssembly support

## Security

The QuickJS sandbox provides strong isolation:

- No access to DOM APIs
- No network access (fetch, XMLHttpRequest)
- No access to localStorage, cookies, etc.
- No access to host application context
- Cannot break out of sandbox

Communication only through the binary protocol ensures no code injection.

## Debugging

Enable debug logging:

```typescript
// Logs are prefixed with [QuickJS]
// Check browser console for:
// - Initialization status
// - Execution errors
// - Command buffer sizes
// - Event dispatch
```

## Example: Complete Integration

```typescript
import { SolidJSExecutor, BridgeHost } from '@velvet/host-web-runtime';

async function runWidget() {
  // Setup
  const iframe = document.querySelector<HTMLIFrameElement>('#widget');
  const executor = new SolidJSExecutor();
  const bridge = new BridgeHost(iframe);

  try {
    // Initialize and execute
    await executor.initialize();
    await executor.executeFromURL('/counter-widget.js');

    // Initial render
    let buffers = executor.getCommandBuffers();
    bridge.renderCommands(buffers, async (nodeId, eventType) => {
      // Handle events
      await executor.dispatchEvent(nodeId, eventType);
      
      // Re-render after event
      const newBuffers = executor.getCommandBuffers();
      bridge.renderCommands(newBuffers);
      executor.clearCommandBuffers();
    });
    executor.clearCommandBuffers();

  } catch (error) {
    console.error('Widget error:', error);
  }
}

runWidget();
```
