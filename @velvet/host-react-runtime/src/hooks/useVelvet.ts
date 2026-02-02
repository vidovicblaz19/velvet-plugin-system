import { useRef, useEffect } from 'react'
import { BridgeHost } from '@velvet/host-web-runtime'
import { useWidgetRuntime } from './useWidgetRuntime'

export function useVelvet(src: string, themeVars?: Record<string, string>) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const bridgeRef = useRef<BridgeHost | null>(null)
  
  const { commandBuffers, onEvent, onApplied, status } = useWidgetRuntime(src)

  // Initialize Bridge when iframe is available
  useEffect(() => {
    if (iframeRef.current && !bridgeRef.current) {
      bridgeRef.current = new BridgeHost(iframeRef.current, themeVars)
    }

    return () => {
        // Cleanup bridge on unmount
        if (bridgeRef.current) {
            bridgeRef.current.dispose()
            bridgeRef.current = null
        }
    }
  }, [themeVars]) // Re-initialize if theme changes

  // Apply commands to bridge
  useEffect(() => {
    if (bridgeRef.current && commandBuffers.length > 0) {
      bridgeRef.current.renderCommands(commandBuffers, onEvent)
      onApplied()
    }
  }, [commandBuffers, onEvent, onApplied])

  return {
    ref: iframeRef,
    status
  }
}
