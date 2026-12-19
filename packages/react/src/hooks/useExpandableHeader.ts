import { useCallback, useRef, useState } from 'react'

export interface ExpandableHeaderController {
  progress: number
  collapsed: boolean
  locked: boolean
  setLocked: (locked: boolean) => void
  onScroll: (scrollTop: number) => void
  expand: () => void
  collapse: () => void
}

export function useExpandableHeader(collapseDistance = 56): ExpandableHeaderController {
  const [progress, setProgress] = useState(0)
  const [locked, setLockedState] = useState(false)
  const lockedRef = useRef(false)

  const setLocked = useCallback((next: boolean) => {
    lockedRef.current = next
    setLockedState(next)
  }, [])

  const onScroll = useCallback(
    (scrollTop: number) => {
      if (lockedRef.current) return
      const ratio = Math.max(0, Math.min(1, scrollTop / Math.max(1, collapseDistance)))
      setProgress(ratio)
    },
    [collapseDistance],
  )

  const expand = useCallback(() => setProgress(0), [])
  const collapse = useCallback(() => setProgress(1), [])

  return {
    progress,
    collapsed: progress >= 0.85,
    locked,
    setLocked,
    onScroll,
    expand,
    collapse,
  }
}
