import { useEffect, useState } from 'react'

export type DeviceTier = 'phone' | 'tablet' | 'desktop'
export type ViewportOrientation = 'portrait' | 'landscape'

export interface ViewportLayout {
  width: number
  height: number
  aspect: number
  orientation: ViewportOrientation
  coarsePointer: boolean
  touch: boolean
  tier: DeviceTier
}

const PHONE_PORTRAIT_MAX_WIDTH = 768
const TABLET_MAX_WIDTH = 1100
const SHORT_LANDSCAPE_MAX_HEIGHT = 500

function readViewportSize(): { width: number; height: number } {
  const visual = window.visualViewport
  const width = visual?.width ?? window.innerWidth
  const height = visual?.height ?? window.innerHeight
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
  }
}

function detectCoarsePointer(): boolean {
  return window.matchMedia('(pointer: coarse)').matches
}

function detectTouch(): boolean {
  return navigator.maxTouchPoints > 0 || 'ontouchstart' in window
}

export function classifyDeviceTier(width: number, height: number): DeviceTier {
  const landscape = width > height
  if (width < PHONE_PORTRAIT_MAX_WIDTH || (landscape && height < SHORT_LANDSCAPE_MAX_HEIGHT)) {
    return 'phone'
  }
  if (width >= TABLET_MAX_WIDTH && height >= SHORT_LANDSCAPE_MAX_HEIGHT) {
    return 'desktop'
  }
  return 'tablet'
}

export function measureViewportLayout(): ViewportLayout {
  const { width, height } = readViewportSize()
  return {
    width,
    height,
    aspect: width / height,
    orientation: width >= height ? 'landscape' : 'portrait',
    coarsePointer: detectCoarsePointer(),
    touch: detectTouch(),
    tier: classifyDeviceTier(width, height),
  }
}

export function applyViewportCssVars(layout: ViewportLayout, root: HTMLElement = document.documentElement) {
  root.style.setProperty('--app-vh', `${layout.height}px`)
  root.style.setProperty('--viewport-w', `${layout.width}px`)
  root.style.setProperty('--viewport-h', `${layout.height}px`)
  root.style.setProperty('--viewport-aspect', layout.aspect.toFixed(4))
}

function applyShellAttributes(layout: ViewportLayout) {
  const shell = document.querySelector('.app-shell')
  if (!(shell instanceof HTMLElement)) return
  shell.dataset.deviceTier = layout.tier
  shell.dataset.orientation = layout.orientation
  shell.dataset.pointer = layout.coarsePointer ? 'coarse' : 'fine'
  applyViewportCssVars(layout, shell)
}

const FALLBACK_LAYOUT: ViewportLayout = {
  width: 1280,
  height: 800,
  aspect: 1.6,
  orientation: 'landscape',
  coarsePointer: false,
  touch: false,
  tier: 'desktop',
}

export function useViewportLayout(): ViewportLayout {
  const [layout, setLayout] = useState<ViewportLayout>(() =>
    typeof window === 'undefined' ? FALLBACK_LAYOUT : measureViewportLayout(),
  )

  useEffect(() => {
    const update = () => {
      const next = measureViewportLayout()
      applyViewportCssVars(next)
      applyShellAttributes(next)
      setLayout((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.orientation === next.orientation &&
        prev.tier === next.tier &&
        prev.coarsePointer === next.coarsePointer &&
        prev.touch === next.touch
          ? prev
          : next,
      )
    }

    update()

    window.addEventListener('resize', update)
    window.addEventListener('orientationchange', update)
    window.visualViewport?.addEventListener('resize', update)
    window.visualViewport?.addEventListener('scroll', update)

    const coarseQuery = window.matchMedia('(pointer: coarse)')
    coarseQuery.addEventListener('change', update)

    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
      window.visualViewport?.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('scroll', update)
      coarseQuery.removeEventListener('change', update)
    }
  }, [])

  useEffect(() => {
    applyViewportCssVars(layout)
    applyShellAttributes(layout)
  }, [layout])

  return layout
}
