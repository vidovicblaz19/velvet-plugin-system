import { useVelvet } from '../hooks/useVelvet'
import { useEffect } from 'react'

export interface VelvetWidgetProps extends React.IframeHTMLAttributes<HTMLIFrameElement> {
  /** URL to the bundled widget code */
  src: string
  /** Optional callback for status updates */
  onStatusChange?: (status: string) => void
  /** CSS variables to inject into the widget iframe for theming */
  themeVars?: Record<string, string>
}

export function VelvetWidget({ 
    src, 
    onStatusChange,
    themeVars, 
    style = {}, 
    ...iframeProps 
}: VelvetWidgetProps) {
  const { ref, status } = useVelvet(src, themeVars)

  // Propagate status if requested
  useEffect(() => {
    if (onStatusChange) {
      onStatusChange(status)
    }
  }, [status, onStatusChange])

  return (
    <iframe
      ref={ref}
      title="Velvet Widget"
      style={{
        width: '100%',
        height: '400px',
        border: 'none',
        display: 'block',
        ...style
      }}
      {...iframeProps}
    />
  )
}
