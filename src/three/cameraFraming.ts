import { Vector3 } from 'three'
import type { CameraPresetId } from '../types'

export const BODY_BOUNDS = {
  width: 0.66,
  height: 1.67,
  depth: 0.3,
  centerY: 0.88,
}

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { position: [number, number, number]; target: [number, number, number]; fullBody: boolean }
> = {
  anterior: { position: [0, 0.98, 3.05], target: [0, 0.88, 0], fullBody: true },
  posterior: { position: [0, 0.98, -3.05], target: [0, 0.88, 0], fullBody: true },
  left: { position: [3.05, 0.98, 0], target: [0, 0.88, 0], fullBody: true },
  right: { position: [-3.05, 0.98, 0], target: [0, 0.88, 0], fullBody: true },
  upper: { position: [0.32, 1.48, 1.55], target: [0, 1.32, 0], fullBody: false },
  lower: { position: [0.28, 0.52, 1.75], target: [0, 0.48, 0], fullBody: false },
  reset: { position: [1.55, 1.08, 2.75], target: [0, 0.88, 0], fullBody: true },
}

const REFERENCE_ASPECT = 0.9

export function framingPadding(canvasWidth: number, canvasHeight: number): number {
  if (canvasHeight < 420) return 1.38
  if (canvasWidth < 520) return 1.28
  if (canvasWidth < 900) return 1.16
  return 1.12
}

export function fitDistance(fovDeg: number, aspect: number, padding: number): number {
  const safeAspect = Math.max(aspect, 0.2)
  const vFov = (fovDeg * Math.PI) / 180
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect)
  const halfHeight = (BODY_BOUNDS.height / 2) * padding
  const halfWidth = (Math.max(BODY_BOUNDS.width, BODY_BOUNDS.depth) / 2) * padding
  const distForHeight = halfHeight / Math.tan(vFov / 2)
  const distForWidth = halfWidth / Math.tan(hFov / 2)
  return Math.max(distForHeight, distForWidth)
}

export function framedPresetPose(
  preset: CameraPresetId,
  fovDeg: number,
  aspect: number,
  padding: number,
): { position: Vector3; target: Vector3; distance: number } {
  const base = CAMERA_PRESETS[preset]
  const target = new Vector3(...base.target)
  const offset = new Vector3(...base.position).sub(target)
  const baseDistance = offset.length()
  const currentFit = fitDistance(fovDeg, aspect, padding)
  const referenceFit = fitDistance(fovDeg, REFERENCE_ASPECT, padding)
  const scale = currentFit / Math.max(referenceFit, 0.001)
  let distance = baseDistance * scale
  if (base.fullBody) {
    distance = Math.max(distance, currentFit)
  }
  offset.setLength(distance)
  return {
    position: target.clone().add(offset),
    target,
    distance,
  }
}
