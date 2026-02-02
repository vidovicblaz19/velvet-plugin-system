import { createFileRoute } from '@tanstack/react-router'
import { VelvetWidget } from '@velvet/host-react-runtime'
import { useState } from 'react'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  const [status, setStatus] = useState('')

  // Theme 1: Blue theme
  const blueTheme = {
    '--primary-color': '#3b82f6',
    '--primary-hover': '#2563eb',
    '--background': '#ffffff',
    '--text-color': '#1f2937',
    '--border-radius': '8px',
    '--font-family': '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }

  // Theme 2: Purple theme
  const purpleTheme = {
    '--primary-color': '#8b5cf6',
    '--primary-hover': '#7c3aed',
    '--background': '#faf5ff',
    '--text-color': '#1e1b4b',
    '--border-radius': '12px',
    '--font-family': 'Georgia, serif',
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>QuickJS SolidJS Renderer Demo</h1>
      <p>Status: {status}</p>

      <div style={{ marginTop: '20px' }}>
        <h3>Blue Theme Widget:</h3>
        <VelvetWidget 
          src="/counter-tool/velvet-quickjs.js" 
          onStatusChange={setStatus}
          themeVars={blueTheme}
          style={{ height: '300px', border: '2px solid #e5e7eb', marginBottom: '20px' }}
        />
        
        <h3>Purple Theme Widget:</h3>
        <VelvetWidget 
          src="/counter-tool/velvet-quickjs.js"
          themeVars={purpleTheme}
          style={{ height: '300px', border: '2px solid #e5e7eb' }}
        />
      </div>
    </div>
  )
}

