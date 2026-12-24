import type { AnatomyStructure, LayerSettings } from '../types'

/** Unselected muscles fade to this fraction of their current layer opacity. */
export const MUSCLE_SELECTION_DIM = 0.5

/** Skin stays this translucent (or lower) while a muscle is selected so the highlight can show through. */
export const SKIN_SELECTION_MAX_OPACITY = 0.2

export function layerOpacity(layers: LayerSettings, id: keyof LayerSettings['opacity']): number {
  return layers.visible[id] ? layers.opacity[id] : 0
}

export function meshRenderOpacity(options: {
  layers: LayerSettings
  structure: AnatomyStructure
  selectedId: string | null
  muscleSelectionActive: boolean
}): number {
  const { layers, structure, selectedId, muscleSelectionActive } = options
  const base = layerOpacity(layers, structure.layer)

  if (!muscleSelectionActive) return base

  if (structure.id === selectedId) return 1

  if (structure.system === 'muscle') {
    return base * MUSCLE_SELECTION_DIM
  }

  if (structure.system === 'skin') {
    if (!layers.visible.skin) return 0
    return Math.min(base, SKIN_SELECTION_MAX_OPACITY)
  }

  return base
}

export function meshTransparency(options: {
  opacity: number
  selectedMuscle: boolean
  dimmedMuscle: boolean
}): { transparent: boolean; depthWrite: boolean } {
  const { opacity, selectedMuscle, dimmedMuscle } = options
  if (selectedMuscle) {
    // Stay fully opaque, but join the transparent pass so renderOrder can draw
    // this mesh after dimmed muscles and it remains visible underneath them.
    return { transparent: true, depthWrite: true }
  }
  if (dimmedMuscle) {
    return { transparent: true, depthWrite: false }
  }
  return {
    transparent: opacity < 0.98,
    depthWrite: opacity > 0.82,
  }
}
