# QuickJS SolidJS Renderer - Minimal Working Example

This is a minimal working example of running SolidJS components in a QuickJS sandbox with binary command buffer communication to render in the host environment.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│            TypeScript Source (Project/frontend)     │
│                                                     │
│  ┌──────────────┐  ┌────────────┐  ┌──────────┐   │
│  │ alloy/       │  │ alloy/     │  │  app.tsx │   │
│  │ buffer.ts    │  │ renderer.ts│  │          │   │
│  └──────────────┘  └────────────┘  └──────────┘   │
│         │                │                │        │
│         └────────────────┴────────────────┘        │
│                      │                             │
│                 Vite Build                         │
│                      │                             │
│              alloy-quickjs.js                      │
└─────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│                   Host (Browser)                    │
│                                                     │
│  ┌──────────────┐         ┌───────────────────┐  │
│  │  React App   │────────▶│  QuickJS Executor │  │
│  │  (index.tsx) │         │   (executor.ts)   │  │
│  └──────────────┘         └───────────────────┘  │
│         │                          │              │
│         │ CommandBuffers[]         │              │
│         ▼                          │              │
│  ┌──────────────┐                 │              │
│  │ PreviewIFrame│                 │              │
│  │ (bridge.ts)  │                 │              │
│  └──────────────┘                 │              │
│         │                          │              │
│         │ Event callbacks          │              │
│         └──────────────────────────┘              │
└─────────────────────────────────────────────────────┘
```

## Components

### TypeScript Source (Project/frontend/src)

The reusable infrastructure built in TypeScript:

#### `alloy/buffer.ts`
- Binary protocol for encoding UI operations  
- **Command Operations**: CREATE_NODE, SET_TEXT, SET_ATTRIBUTE, APPEND_CHILD, SET_ROOT, ADD_LISTENER
- **BinaryCommandWriter**: Encodes commands into compact binary format (~75% savings vs JSON)
- **BinaryCommandReader**: Host-side decoder (in playground/src/lib/buffer.ts)

#### `alloy/renderer.ts`
- SolidJS universal renderer implementation
- **GenNode**: Virtual DOM nodes that emit binary commands
- **createRenderer**: SolidJS integration with custom render target
- **Event system**: Bidirectional event handling
- Reusable across any SolidJS components

#### `app.tsx`
- Example counter component using SolidJS
- Standard JSX/TSX syntax
- Reactive state with createSignal
- Event handlers with proper flush calls

### Build Output

**`dist/alloy-quickjs.js`** - Compiled bundle that runs in QuickJS
- Contains all renderer infrastructure + app code
- Self-initializing on module load
- Exposes `__alloy_handle_event` for host communication

### Host Infrastructure (examples/playground/src)

1. **lib/buffer.ts** - Binary command protocol (shared with frontend)
2. **lib/quickjs/executor.ts** - SolidJSExecutor class
   - Manages QuickJS runtime and context
   - Captures binary command buffers
   - Handles event dispatch
   - Provides globals: `log`, `__flush_commands`

3. **lib/preview/bridge.ts** - PreviewBridge class  
   - Renders binary commands in iframe
   - DOMNodeRegistry tracks elements by ID
   - Executes commands to build real DOM
   - Event listeners and callbacks

4. **components/PreviewIFrame.tsx** - React component
   - Accepts command buffers as props
   - Manages iframe lifecycle
   - Bridges events back to executor

5. **routes/index.tsx** - Main integration
   - Loads QuickJS runtime
   - Fetches and executes bundle
   - Displays results in iframe

## Data Flow

### Building Components
1. Write TypeScript/TSX in `Project/frontend/src`
2. Use SolidJS APIs (createSignal, JSX, etc.)
3. Run `npm run build` to compile to `dist/alloy-quickjs.js`
4. Copy bundle to `playground/public/counter-tool/`

### Initial Render
1. Host loads QuickJS and initializes executor
2. Bundle code executes in sandbox
3. SolidJS components create GenNodes, which write binary commands
4. Commands flushed to host via `__flush_commands()`
5. Host receives Uint8Array buffers
6. PreviewBridge decodes and renders to iframe DOM

### Event Handling
1. User clicks button in iframe
2. PreviewBridge captures event, calls `onEvent(nodeId, eventType)`
3. Host calls `executor.dispatchEvent(nodeId, eventType)`
4. QuickJS executes `__alloy_handle_event(nodeId, eventType)`
5. Event handler updates reactive signal
6. SolidJS effect re-runs, creates new binary commands
7. New commands flushed and rendered

## Binary Protocol Format

Each command follows this structure:

```
[opcode: u8] [nodeId: u32] [payload...]
```

Example - CREATE_NODE:
```
[1] [nodeId: u32] [tagLength: u32] [tagBytes...]
```

Example - SET_TEXT:
```
[2] [nodeId: u32] [textLength: u32] [textBytes...]
```

Example - APPEND_CHILD:
```
[4] [parentId: u32] [childId: u32]
```

All integers are little-endian. Strings are length-prefixed UTF-8.

## Running the Example

### Build the component bundle:
```bash
cd Project/frontend
npm install
npm run build
# Outputs to dist/alloy-quickjs.js
cp dist/alloy-quickjs.js ../playground/public/counter-tool/
```

### Run the playground:
```bash
cd examples/playground
npm install
npm run dev
```

Navigate to `http://localhost:3000` to see the counter demo.

## Development Workflow

### Creating New Components

1. Edit `Project/frontend/src/app.tsx` (or create new components)
2. Use full SolidJS APIs - they work through the universal renderer
3. Build: `cd Project/frontend && npm run build`
4. Copy bundle: `cp dist/alloy-quickjs.js ../playground/public/counter-tool/`
5. Refresh browser - QuickJS will run the updated code

### The renderer and reactivity are reusable infrastructure

- `alloy/buffer.ts` and `alloy/renderer.ts` are framework code
- Any SolidJS component can use them
- Create different apps by changing `app.tsx`
- Build system handles bundling everything together

## Key Features

✅ **Sandboxed Execution**: Components run in isolated QuickJS environment  
✅ **Binary Communication**: Efficient command buffer protocol  
✅ **Reactive Updates**: Signal-based reactivity system  
✅ **Event Handling**: Two-way communication between sandbox and host  
✅ **No Network I/O**: Everything runs in-browser  
✅ **Type-Safe**: TypeScript on host side  

## Limitations

This is a minimal example. Production improvements would include:

- More complete DOM API coverage
- Proper diff/patch algorithm for updates
- Better error handling and recovery
- Component lifecycle management
- Props and children diffing
- CSS-in-JS support
- DevTools integration

## Inspired By

This implementation is inspired by the [Alloy project](../../alloy), which demonstrates:
- Binary stream protocol for Rust ↔ JavaScript communication
- SolidJS universal renderer pattern
- Efficient command encoding for low-overhead IPC

## Files Structure

### TypeScript Sources (Project/frontend/src)
- `alloy/buffer.ts` - Binary command protocol (reusable)
- `alloy/renderer.ts` - SolidJS universal renderer (reusable)
- `app.tsx` - Example counter component

### Built Bundle
- `examples/frontend/dist/alloy-quickjs.js` - Compiled output

### Host Infrastructure (examples/playground/src)
- `lib/buffer.ts` - Binary command decoder
- `lib/quickjs/executor.ts` - Enhanced with SolidJSExecutor
- `lib/preview/bridge.ts` - Command renderer
- `components/PreviewIFrame.tsx` - React iframe component
- `routes/index.tsx` - Main integration page

### Public Assets
- `playground/public/counter-tool/alloy-quickjs.js` - Bundle loaded by QuickJS

## Next Steps

To extend this example:

1. **Add more DOM operations**: insertBefore, removeChild, replaceChild
2. **Improve reactivity**: Add batch updates, derived signals
3. **Component system**: Props, children, composition
4. **Styling**: CSS modules, styled components
5. **Routing**: Client-side navigation in sandbox
6. **Hot reload**: Update components without full refresh
