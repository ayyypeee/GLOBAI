import { useCallback, useEffect, useState } from 'react'

export const LIVE = 15000

export function useLoad(loader, interval = 0) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)

  const reload = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    let cancelled = false
    loader()
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [loader, tick])

  useEffect(() => {
    if (!interval) return
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') reload()
    }, interval)
    return () => clearInterval(id)
  }, [interval, reload])

  return { data, setData, error, loading: data === null && !error, reload }
}