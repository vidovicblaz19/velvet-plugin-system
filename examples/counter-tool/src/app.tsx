/**
 * Counter Application for QuickJS Sandbox
 *
 * Standard SolidJS application using the Alloy custom renderer.
 * This application creates reactive UI that gets translated to binary commands
 * sent to the host for rendering in an iframe.
 */

import { createSignal, JSX } from "solid-js";

export function Counter() {
  const [count, setCount] = createSignal(0);

  const containerStyle: JSX.CSSProperties = {
    padding: '24px',
    'font-family': 'var(--font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)',
    'max-width': '320px',
    margin: '0 auto',
    'background-color': 'var(--background, #ffffff)',
    'border-radius': 'var(--border-radius, 12px)',
    'box-shadow': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
  };

  const headerStyle: JSX.CSSProperties = {
    'font-size': '20px',
    'font-weight': '600',
    'margin-bottom': '16px',
    'text-align': 'center',
    color: 'var(--text-color, #1f2937)'
  };

  const countStyle: JSX.CSSProperties = {
    'font-size': '48px',
    'font-weight': '700',
    'text-align': 'center',
    'margin-bottom': '24px',
    color: 'var(--primary-color, #3b82f6)'
  };

  const buttonGroupStyle: JSX.CSSProperties = {
    display: 'flex',
    gap: '8px',
    'justify-content': 'center'
  };

  const buttonStyle: JSX.CSSProperties = {
    padding: '8px 16px',
    'font-size': '14px',
    'font-weight': '500',
    'border-radius': 'var(--border-radius, 6px)',
    border: '1px solid #e5e7eb',
    background: '#f9fafb',
    cursor: 'pointer',
    transition: 'all 0.2s',
    color: 'var(--text-color, #374151)'
  };

  const primaryButtonStyle: JSX.CSSProperties = {
    ...buttonStyle,
    background: 'var(--primary-color, #3b82f6)',
    color: 'white',
    border: 'none'
  };

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>Activity Counter</div>
      <div style={countStyle}>{count()}</div>
      
      <div style={buttonGroupStyle}>
        <button style={buttonStyle} onClick={() => setCount((c) => c - 1)}>
          -1
        </button>
        <button style={buttonStyle} onClick={() => setCount(0)}>
          Reset
        </button>
        <button 
          style={primaryButtonStyle} 
          onClick={() => setCount((c) => c + 1)}
        >
          +1
        </button>
      </div>
    </div>
  );
}
