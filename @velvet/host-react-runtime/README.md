# @velvet/host-react-runtime

React components and hooks for embedding Velvet widgets. Drop-in component with theme support.

## Why React Package?

While `@velvet/host-web-runtime` works with any framework, React developers need lifecycle management, refs, and hooks. This package handles the boilerplate: iframe creation, executor initialization, event forwarding, and cleanup.

## Installation

```bash
npm install file:../path/to/@velvet/host-react-runtime
```

## Usage

```tsx
import { VelvetWidget } from '@velvet/host-react-runtime';

function App() {
  return <VelvetWidget src="/widget.js" style={{ height: '400px' }} />;
}
```

### With Theme Variables

Inject CSS variables for consistent styling:

```tsx
<VelvetWidget 
  src="/widget.js"
  themeVars={{
    '--primary': '#3b82f6',
    '--bg': '#ffffff',
    '--text': '#1f2937',
    '--radius': '8px'
  }}
/>
```

Widgets use `var(--primary)` in their styles—perfect for dark mode support.

### With Status Callback

```tsx
const [status, setStatus] = useState('');

<VelvetWidget src="/widget.js" onStatusChange={setStatus} />
```

## API

### `<VelvetWidget>`

- `src: string` - Widget bundle URL (required)
- `themeVars?: Record<string, string>` - CSS variables to inject
- `onStatusChange?: (status: string) => void` - Status callback
- Standard iframe props (`style`, `className`, etc.)

### `useVelvet(src, themeVars?)`

Low-level hook for custom integration. Returns `{ iframeRef, status }`.

## Potential Improvements

- [ ] **Props API**: Pass initialization data from host to widget
- [ ] **Error boundaries**: Catch and display widget crashes
- [ ] **Loading states**: Built-in spinners and placeholders
- [ ] **Resize observer**: Auto-adjust iframe height to content
- [ ] **Vue/Svelte adapters**: Framework-agnostic component API

```tsx
import { useVelvet } from '@velvet/host-react-runtime'

function CustomWidget({ src }) {
  const { ref, status } = useVelvet(src, themeVars)
  
  return (
    <div>
      <p>Status: {status}</p>
      <iframe ref={ref} style={{ width: '100%', height: '400px' }} />
    </div>
  )
}
```

#### Returns

- `ref: React.RefObject<HTMLIFrameElement>` - Ref to attach to iframe
- `status: string` - Current widget status

### `useWidgetRuntime(scriptUrl)`

Very low-level hook for QuickJS runtime management. Most users should use `useVelvet` instead.

#### Returns

- `status: string` - Current runtime status
- `commandBuffers: Uint8Array[]` - Binary command buffers from widget
- `onEvent: (nodeId, eventType) => void` - Function to dispatch events to widget
- `onApplied: () => void` - Callback after commands are applied

## TypeScript

Full TypeScript support included. All types are exported:

```tsx
import type { 
  VelvetWidgetProps, 
  ThemeVars,
  UseWidgetRuntimeResult 
} from '@velvet/host-react-runtime'
```

## Example: Multiple Themes

```tsx
import { VelvetWidget } from '@velvet/host-react-runtime'

function App() {
  const lightTheme = {
    '--primary-color': '#3b82f6',
    '--background': '#ffffff',
    '--text-color': '#1f2937',
  }

  const darkTheme = {
    '--primary-color': '#60a5fa',
    '--background': '#1f2937',
    '--text-color': '#f9fafb',
  }

  return (
    <div>
      <h2>Light Theme</h2>
      <VelvetWidget src="/widget.js" themeVars={lightTheme} />
      
      <h2>Dark Theme</h2>
      <VelvetWidget src="/widget.js" themeVars={darkTheme} />
    </div>
  )
}
```

## Dependencies

- `@velvet/protocol` - Binary protocol definitions
- `@velvet/host-web-runtime` - QuickJS runtime and bridge
- `react` (peer dependency)

## Development

```bash
# Install dependencies
npm install

# Build package
npm run build

# Watch mode for development
npm run dev

# Type check
npm run type-check
```

## License

MIT
