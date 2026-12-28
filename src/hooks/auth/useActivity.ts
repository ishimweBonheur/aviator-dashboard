import { useEffect, useState } from 'react'

// This window controls report polling only. The server decides session expiry.
export function useActivity() {
  const [active, setActive] = useState(false)
  useEffect(() => {
    let timeout: number
    const resume = () => {
      if (document.hidden) return
      setActive(true)
      clearTimeout(timeout)
      timeout = window.setTimeout(() => setActive(false), 15000)
    }
    const hide = () => { if (document.hidden) setActive(false) }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart']
    events.forEach(event => window.addEventListener(event, resume, { passive: true }))
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearTimeout(timeout)
      events.forEach(event => window.removeEventListener(event, resume))
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  return active
}
