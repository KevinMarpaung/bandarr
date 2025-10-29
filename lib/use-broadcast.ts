"use client"

import { useEffect } from "react"

/**
 * New hook for cross-tab/window real-time updates
 * Uses BroadcastChannel API to notify all tabs when data changes
 */
export function useBroadcast(channel: string, onMessage: (data: any) => void) {
  useEffect(() => {
    // Check if BroadcastChannel is supported
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
      return
    }

    try {
      const bc = new BroadcastChannel(channel)

      const handleMessage = (event: MessageEvent) => {
        onMessage(event.data)
      }

      bc.addEventListener("message", handleMessage)

      return () => {
        bc.removeEventListener("message", handleMessage)
        bc.close()
      }
    } catch (e) {
      console.log("[v0] BroadcastChannel not available:", e)
    }
  }, [channel, onMessage])
}

export function broadcastDataUpdate(channel: string, data: any) {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
    return
  }

  try {
    const bc = new BroadcastChannel(channel)
    bc.postMessage({ type: "data-update", data, timestamp: Date.now() })
    bc.close()
  } catch (e) {
    console.log("[v0] Broadcast error:", e)
  }
}
