# Velvet

**A secure plugin system inspired by Figma's architecture.** Run untrusted UI code in QuickJS sandboxes with binary protocol communication—10x more efficient than JSON.

## Why?

Modern apps need plugin systems, but executing third-party code is dangerous. Velvet solves this by running widgets in completely isolated QuickJS VMs with zero access to your application or browser APIs. Inspired by [Figma's plugin architecture](https://www.figma.com/blog/how-we-built-the-figma-plugin-system/).

**Why binary protocol?** JSON serialization is slow and bloated. A binary protocol reduces payload size by ~90% and eliminates parsing overhead—critical when thousands of DOM commands flow between sandbox and host.

**Why QuickJS + SolidJS?** QuickJS provides true isolation (separate JS runtime) with minimal overhead (~1MB). SolidJS's fine-grained reactivity generates fewer commands than VDOM frameworks, perfect for cross-boundary communication.

## Quick Start

```tsx
// 1. Write a widget (SolidJS)
import { createSignal } from "solid-js";

export function Counter() {
  const [count, setCount] = createSignal(0);
  return <button onClick={() => setCount(c => c + 1)}>Count: {count()}</button>;
}

// 2. Embed in host app (React/Vue/etc)
import { VelvetWidget } from '@velvet/host-react-runtime';

<VelvetWidget src="/widget.js" style={{ height: '400px' }} />
```

## Architecture

```
Host App (React/Vue) → @velvet/host-web-runtime → QuickJS VM → @velvet/solid-sdk
                              ↓ Binary Protocol ↑
                              iframe Renderer
```

- **`@velvet/protocol`**: Binary encoding for DOM commands and events
- **`@velvet/host-web-runtime`**: Manages QuickJS VM and iframe rendering
- **`@velvet/host-react-runtime`**: React components and hooks
- **`@velvet/solid-sdk`**: SolidJS universal renderer for sandbox

## Project Structure

```
@velvet/                   # Core SDK packages
├── protocol/              # Binary protocol (shared)
├── host-web-runtime/      # QuickJS runtime + DOM bridge
├── host-react-runtime/    # React integration
└── solid-sdk/             # Sandbox renderer

examples/
├── counter-tool/          # Example widget
└── playground/            # Demo React app
```

## Running the Demo

```bash
# Build the example widget
cd examples/counter-tool && npm install && npm run build

# Copy to playground
cp dist/velvet-quickjs.js ../playground/public/counter-tool/

# Run the demo
cd ../playground && npm install && npm run dev
```

## Security

- ✅ **No DOM access**: Widgets can't touch real DOM or browser APIs
- ✅ **No network**: No fetch, XMLHttpRequest, or WebSocket
- ✅ **No host context**: Can't access parent window or globals
- ✅ **Binary only**: All communication through typed binary protocol

Similar to [Figma's security model](https://www.figma.com/blog/an-update-on-plugin-security/).

## Potential Improvements

- [ ] **Widget props/config**: Pass initialization data from host to widgets
- [ ] **TypeScript SDK**: Generate types from binary protocol definitions
- [ ] **Widget marketplace**: Package manager and discovery system
- [ ] **Performance metrics**: Built-in profiling for command throughput
- [ ] **Txiki.js runtime**: Migrate from QuickJS for better ES6+ support
- [ ] **Multi-widget composition**: Allow widgets to embed other widgets
- [ ] **Hot reload**: Live widget updates during development
- [ ] **State persistence**: Serialize/restore widget state across sessions

## Inspiration

- [How Figma Built Their Plugin System](https://www.figma.com/blog/how-we-built-the-figma-plugin-system/)
- [Figma Plugin Security Model](https://www.figma.com/blog/an-update-on-plugin-security/)

## License

MIT
