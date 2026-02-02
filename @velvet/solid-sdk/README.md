# @velvet/solid-sdk

SolidJS universal renderer for QuickJS sandbox. Translates reactive UI updates into binary commands.

## Why SolidJS in the Sandbox?

**Fine-grained reactivity**: SolidJS updates only changed values, not entire component trees. Fewer updates = fewer binary commands = better performance.

**Universal rendering**: SolidJS supports custom renderers. We implement one that outputs binary commands instead of DOM mutations, perfect for cross-boundary communication.

**Small runtime**: ~7KB gzipped. QuickJS has limited memory—bloated frameworks won't fit.

## How It Works

```
createSignal() → value changes → renderer intercepts → binary command → host applies to DOM
```

No virtual DOM, no diffing—just precise commands for exactly what changed.

## Installation

```json
{
  "dependencies": {
    "@velvet/solid-sdk": "file:../../@velvet/solid-sdk",
    "solid-js": "^1.8.0"
  }
}
```

## Vite Config

```typescript
import { defineConfig } from "vite";
import solidPlugin from "vite-plugin-solid";

export default defineConfig({
  plugins: [
    solidPlugin({
      solid: {
        moduleName: "@velvet/solid-sdk",  // Use our renderer
        generate: "universal",
      },
    }),
  ],
  build: {
    target: "es2019",  // QuickJS compatibility
    lib: {
      entry: "src/main.tsx",
      formats: ["iife"],  // Self-contained bundle
    },
  },
});
```

## Usage

```tsx
import { createSignal } from "solid-js";
import { render, initRenderer, BinaryCommandWriter, VDOMNode, setRoot, flushCommands } from "@velvet/solid-sdk";

function Counter() {
  const [count, setCount] = createSignal(0);
  return <button onClick={() => setCount(c => c + 1)}>Count: {count()}</button>;
}

const writer = new BinaryCommandWriter();
initRenderer(writer);

const root = new VDOMNode("div");
render(() => <Counter />, root);
setRoot(root);

await flushCommands(); // Sends to host
```

## Potential Improvements

- [ ] **Suspense support**: Async data loading in widgets
- [ ] **Context API**: Share state across widget components
- [ ] **Fragment optimization**: Reduce command count for lists
- [ ] **Preact adapter**: Alternative to SolidJS for smaller bundles
- [ ] **CSS-in-JS**: Inject styles via binary commands
- [ ] **Portal support**: Render outside widget root
      </button>
    </div>
  );
}
```

### Entry Point

```tsx
import { 
  BinaryCommandWriter, 
  initRenderer, 
  render, 
  setRoot, 
  flushCommands,
  VDOMNode 
} from "@velvet/solid-sdk";
import { Counter } from "./app";

async function main() {
  // 1. Create command writer
  const writer = new BinaryCommandWriter();
  
  // 2. Initialize renderer with writer
  initRenderer(writer);

  // 3. Create root node
  const rootNode = new VDOMNode("div");
  
  // 4. Render app into root
  render(() => <Counter />, rootNode);
  
  // 5. Set as root element
  setRoot(rootNode);

  // 6. Send commands to host
  await flushCommands();
  
  log("App initialized!");
}

main();
```

## API Reference

### Rendering Functions

#### `initRenderer(writer: BinaryCommandWriter)`
Initializes the renderer with a command writer. Must be called before rendering.

```typescript
const writer = new BinaryCommandWriter();
initRenderer(writer);
```

#### `render(component, container)`
Renders a component into a container node.

```typescript
const root = new VDOMNode("div");
render(() => <App />, root);
```

#### `setRoot(node: VDOMNode)`
Marks a node as the root element. Generates SET_ROOT command.

```typescript
setRoot(rootNode);
```

#### `flushCommands()`
Sends accumulated commands to the host. Should be called after rendering and after events.

```typescript
await flushCommands();
```

### VDOMNode

Virtual DOM node that generates binary commands:

```typescript
class VDOMNode {
  id: number;           // Unique node ID
  tag: string;          // HTML tag name
  children: VDOMNode[];
  parent: VDOMNode | null;
  textContent: string;
  styles: Record<string, string>;
  attributes: Record<string, string>;
  
  appendChild(child: VDOMNode | string): void;
  insertBefore(newChild, refChild): void;
  removeChild(child: VDOMNode): void;
  addEventListener(event: string, handler: Function): void;
}
```

#### Example Usage

```typescript
const div = new VDOMNode("div");
const button = new VDOMNode("button");

button.textContent = "Click me";
button.addEventListener("click", () => {
  log("Clicked!");
});

div.appendChild(button);
```

### Event Handling

#### `dispatchEvents(buffer: ArrayBuffer)`
Processes binary event buffer from host. Automatically registered globally.

```typescript
// Called automatically by host via:
globalThis.__bridge_dispatch_events(buffer);
```

Events are batched using SolidJS `batch()` to minimize reactive updates.

### SolidJS Primitives

All standard SolidJS exports are re-exported:

```typescript
import {
  // Reactivity
  createSignal,
  createEffect,
  createMemo,
  batch,
  untrack,
  
  // Control Flow
  For,
  Show,
  Suspense,
  Switch,
  Match,
  Index,
  ErrorBoundary,
} from "@velvet/solid-sdk";
```

## Component Patterns

### Reactive State

```tsx
import { createSignal, createEffect } from "solid-js";

function Example() {
  const [name, setName] = createSignal("World");
  
  createEffect(() => {
    log(`Name changed to: ${name()}`);
  });
  
  return (
    <div>
      <h1>Hello {name()}!</h1>
      <button onClick={() => setName("SolidJS")}>
        Change Name
      </button>
    </div>
  );
}
```

### Computed Values

```tsx
import { createSignal, createMemo } from "solid-js";

function TodoList() {
  const [todos, setTodos] = createSignal([
    { id: 1, text: "Learn Velvet", done: false },
    { id: 2, text: "Build widget", done: true },
  ]);
  
  const remaining = createMemo(() => 
    todos().filter(t => !t.done).length
  );
  
  return (
    <div>
      <p>Remaining: {remaining()}</p>
    </div>
  );
}
```

### Control Flow

```tsx
import { For, Show } from "solid-js";

function ItemList() {
  const [items, setItems] = createSignal([1, 2, 3]);
  const [showList, setShowList] = createSignal(true);
  
  return (
    <div>
      <Show when={showList()}>
        <ul>
          <For each={items()}>
            {(item) => <li>Item {item}</li>}
          </For>
        </ul>
      </Show>
    </div>
  );
}
```

### Event Handlers

```tsx
function EventExample() {
  const [clicks, setClicks] = createSignal(0);
  
  const handleClick = (e: any) => {
    log("Clicked at:", e.data?.x, e.data?.y);
    setClicks(c => c + 1);
  };
  
  return (
    <button onClick={handleClick}>
      Clicked {clicks()} times
    </button>
  );
}
```

## Styling

### Inline Styles (Object)

```tsx
function StyledComponent() {
  const buttonStyle = {
    padding: '10px 20px',
    'background-color': '#3b82f6',
    color: 'white',
    'border-radius': '6px',
    border: 'none',
    cursor: 'pointer',
  };
  
  return <button style={buttonStyle}>Click me</button>;
}
```

### Inline Styles (String)

```tsx
function StyledDiv() {
  return (
    <div style="padding: 20px; background: #f0f0f0;">
      Content
    </div>
  );
}
```

### Dynamic Styles

```tsx
function DynamicStyle() {
  const [active, setActive] = createSignal(false);
  
  return (
    <button 
      style={{
        background: active() ? '#3b82f6' : '#9ca3af',
        color: 'white',
      }}
      onClick={() => setActive(!active())}
    >
      Toggle
    </button>
  );
}
```

## Generated Commands

Here's what happens under the hood:

```tsx
<div>
  <button onClick={handleClick}>
    Count: {count()}
  </button>
</div>
```

Generates:

```
CREATE_NODE(id: 1, tag: "div")
CREATE_NODE(id: 2, tag: "button")
SET_TEXT(id: 2, text: "Count: 0")
ADD_LISTENER(id: 2, event: "click")
APPEND_CHILD(parent: 1, child: 2)
SET_ROOT(id: 1)
```

When count updates:

```
SET_TEXT(id: 2, text: "Count: 1")
```

## Supported Events

The following event types are supported:

- `click`
- `mousemove`
- `mousedown`
- `mouseup`
- `keydown`
- `keyup`

Event data varies by type:

```typescript
// Mouse events
{ x: number, y: number }

// Keyboard events
{ key: string }

// Window events (resize)
{ width: number, height: number }
```

## Limitations

### No Browser APIs

The QuickJS environment doesn't have browser APIs:

```typescript
// ❌ Not available:
document.querySelector()
window.location
localStorage
fetch()
XMLHttpRequest
setTimeout() // Use createEffect instead
```

### No innerHTML

For security, innerHTML is not supported:

```typescript
// ❌ Won't work:
<div innerHTML="<span>HTML</span>" />

// ✅ Use JSX instead:
<div><span>HTML</span></div>
```

### Limited Style Properties

Style properties must be valid CSS properties. Use camelCase or kebab-case:

```typescript
// ✅ Both work:
style={{ backgroundColor: 'red' }}
style={{ 'background-color': 'red' }}
```

## Performance

### Bundle Size

Typical widget bundle:
- SolidJS runtime: ~8KB
- @velvet/protocol: ~3KB
- @velvet/solid-sdk: ~5KB
- Your code: varies
- **Total: ~20KB + your code**

### Render Performance

- Initial render: 100-500 commands, ~2-5ms
- Update: 1-50 commands, ~0.5-2ms
- Event handling: ~1-2ms round-trip

### Memory Usage

- Per widget instance: ~500KB-2MB
- Includes QuickJS VM overhead
- Garbage collected by QuickJS

## Debugging

### Console Logging

```typescript
// Available in sandbox:
log("Debug message");
console.log("Info");
console.warn("Warning");
console.error("Error");
```

Logs appear in the host application's console with `[QuickJS]` prefix.

### Error Handling

```typescript
try {
  // Your code
} catch (err) {
  log("Error:", err?.message || String(err));
}
```

### Inspecting Commands

```typescript
const writer = new BinaryCommandWriter();
initRenderer(writer);

// ... render ...

const buffer = writer.flush();
log("Generated", buffer.length, "bytes");
```

## Advanced Patterns

### Conditional Rendering

```tsx
function Conditional() {
  const [show, setShow] = createSignal(true);
  
  return (
    <Show 
      when={show()} 
      fallback={<p>Hidden</p>}
    >
      <p>Visible</p>
    </Show>
  );
}
```

### Lists

```tsx
function List() {
  const [items, setItems] = createSignal([1, 2, 3]);
  
  return (
    <For each={items()}>
      {(item, index) => (
        <div>
          Item {index() + 1}: {item}
        </div>
      )}
    </For>
  );
}
```

### Context

```tsx
import { createContext, useContext } from "solid-js";

const ThemeContext = createContext("light");

function ThemedButton() {
  const theme = useContext(ThemeContext);
  
  return (
    <button style={{ 
      background: theme === "dark" ? "#333" : "#fff" 
    }}>
      Button
    </button>
  );
}
```

## Testing

Since the code runs in QuickJS, testing requires a QuickJS environment:

```typescript
// In a QuickJS test environment:
import { test } from "your-test-framework";

test("counter increments", async () => {
  const writer = new BinaryCommandWriter();
  initRenderer(writer);
  
  const root = new VDOMNode("div");
  render(() => <Counter />, root);
  
  const buffer = writer.flush();
  // Assert buffer contains expected commands
});
```

## Best Practices

### 1. Keep Components Small

Break down complex UIs into small, focused components.

### 2. Minimize Re-renders

Use `createMemo` for expensive computations:

```tsx
const filtered = createMemo(() => 
  items().filter(heavyFilter)
);
```

### 3. Batch Updates

Use `batch()` when updating multiple signals:

```tsx
import { batch } from "solid-js";

batch(() => {
  setName("John");
  setAge(30);
  setCity("NYC");
});
```

### 4. Cleanup Effects

```tsx
createEffect((prev) => {
  const timer = setInterval(() => {
    // Do something
  }, 1000);
  
  return () => clearInterval(timer);
});
```

### 5. Error Boundaries

Wrap components that might error:

```tsx
<ErrorBoundary fallback={<div>Error occurred</div>}>
  <RiskyComponent />
</ErrorBoundary>
```

## Example: Complete Widget

```tsx
// app.tsx
import { createSignal, For } from "solid-js";

interface Todo {
  id: number;
  text: string;
  done: boolean;
}

export function TodoApp() {
  const [todos, setTodos] = createSignal<Todo[]>([
    { id: 1, text: "Learn Velvet", done: false },
  ]);
  
  const addTodo = () => {
    setTodos([...todos(), {
      id: Date.now(),
      text: "New todo",
      done: false,
    }]);
  };
  
  const toggle = (id: number) => {
    setTodos(todos().map(t => 
      t.id === id ? { ...t, done: !t.done } : t
    ));
  };
  
  return (
    <div style={{ padding: '20px' }}>
      <h1>Todo List</h1>
      <button onClick={addTodo}>Add Todo</button>
      <ul>
        <For each={todos()}>
          {(todo) => (
            <li 
              onClick={() => toggle(todo.id)}
              style={{
                'text-decoration': todo.done ? 'line-through' : 'none',
                cursor: 'pointer',
              }}
            >
              {todo.text}
            </li>
          )}
        </For>
      </ul>
    </div>
  );
}

// main.tsx
import { BinaryCommandWriter, initRenderer, render, setRoot, flushCommands, VDOMNode } from "@velvet/solid-sdk";
import { TodoApp } from "./app";

async function main() {
  const writer = new BinaryCommandWriter();
  initRenderer(writer);
  
  const root = new VDOMNode("div");
  render(() => <TodoApp />, root);
  setRoot(root);
  
  await flushCommands();
  log("Todo app ready!");
}

main();
```
