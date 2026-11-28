import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/** Scroll the in-phone scroll container back to the top on navigation. */
export function useScrollReset<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [pathname])
  return ref
}
