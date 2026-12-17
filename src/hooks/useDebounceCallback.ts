import { useCallback, useEffect, useRef } from 'react'

/**
 * Returns a stable debounced version of `callback`. The callback runs once,
 * `delay` ms after the last call. Always uses the latest `callback`, so it
 * never sees stale props or state. The pending call is cancelled on unmount.
 */
export function useDebounceCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay = 300,
) {
  const callbackRef = useRef(callback)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // keep the ref pointing at the newest callback
  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  const cancel = useCallback(() => {
    clearTimeout(timerRef.current)
  }, [])

  // cancel any pending call when the component unmounts
  useEffect(() => cancel, [cancel])

  const debounced = useCallback(
    (...args: Args) => {
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => callbackRef.current(...args), delay)
    },
    [delay],
  )

  return Object.assign(debounced, { cancel })
}
