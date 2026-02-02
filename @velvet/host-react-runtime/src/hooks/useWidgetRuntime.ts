import { useState, useRef, useEffect, useCallback } from 'react'
import { SolidJSExecutor } from '@velvet/host-web-runtime'

export interface UseWidgetRuntimeResult {
  status: string
  commandBuffers: Uint8Array[]
  onEvent: (nodeId: number, eventType: string) => void
  onApplied: () => void
}

export function useWidgetRuntime(scriptUrl: string): UseWidgetRuntimeResult {
  const [commandBuffers, setCommandBuffers] = useState<Uint8Array[]>([])
  const [status, setStatus] = useState<string>('Initializing...')
  const executorRef = useRef<SolidJSExecutor | null>(null)

  useEffect(() => {
    let mounted = true

    async function init() {
      try {
        setStatus('Loading QuickJS runtime...')
        const exec = new SolidJSExecutor()
        await exec.initialize()
        
        if (!mounted) {
            exec.dispose()
            return
        }

        setStatus('Executing component...')
        
        await exec.executeFromURL(scriptUrl)
        
        const buffers = exec.getCommandBuffers()
        setCommandBuffers(buffers)
        // We can safely clear the executor's buffer reference as we've captured the current one
        exec.clearCommandBuffers()
        
        executorRef.current = exec
        setStatus(`Rendered successfully!`)
        
      } catch (error) {
        console.error('Initialization error:', error)
        setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`)
      }
    }

    init()

    return () => {
      mounted = false
      executorRef.current?.dispose()
    }
  }, [scriptUrl])

  const onEvent = useCallback(async (nodeId: number, eventType: string) => {
    const executor = executorRef.current
    if (!executor) return

    // console.log(`[useWidgetRuntime] Event: ${eventType} on node ${nodeId}`)
    await executor.dispatchEvent(nodeId, eventType)
    
    const newBuffers = executor.getCommandBuffers()
    if (newBuffers.length > 0) {
        setCommandBuffers(newBuffers)
        executor.clearCommandBuffers()
    }
  }, [])

  // Callback for when the view has applied the commands
  const onApplied = useCallback(() => {
    // Currently nothing to do here as we eagerly clear buffers from executor
    // But useful if we needed to sync render state
  }, [])

  return {
    status,
    commandBuffers,
    onEvent,
    onApplied
  }
}
