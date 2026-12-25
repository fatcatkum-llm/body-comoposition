import { Box3, Vector3 } from 'three'
import type { CameraPresetId } from '../types'

export interface StructureFocusBounds {
  min: [number, number, number]
  max: [number, number, number]
}

export interface ViewportOcclusion {
  bottom: number
  right: number
}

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

function clamp01(value: number): number {
  return Math.min(0.72, Math.max(0, value))
}

export function framedStructurePose(options: {
  bounds: StructureFocusBounds
  fovDeg: number
  aspect: number
  cameraPosition: Vector3
  cameraTarget: Vector3
  padding?: number
  occlusion?: ViewportOcclusion
}): { position: Vector3; target: Vector3; distance: number } {
  const box = new Box3(
    new Vector3(...options.bounds.min),
    new Vector3(...options.bounds.max),
  )
  const center = box.getCenter(new Vector3())
  const size = box.getSize(new Vector3())
  const padding = options.padding ?? 1.62
  const bottom = clamp01(options.occlusion?.bottom ?? 0)
  const right = clamp01(options.occlusion?.right ?? 0)
  const visibleV = Math.max(0.28, 1 - bottom)
  const visibleH = Math.max(0.34, 1 - right)

  const safeAspect = Math.max(options.aspect, 0.2)
  const vFov = (options.fovDeg * Math.PI) / 180
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect)
  const halfHeight = Math.max(size.y * 0.5, 0.05) * padding
  const halfWidth = Math.max(size.x, size.z, 0.08) * 0.5 * padding
  const distForHeight = halfHeight / Math.tan(vFov / 2) / visibleV
  const distForWidth = halfWidth / Math.tan(hFov / 2) / visibleH
  const distance = Math.min(4.2, Math.max(1.05, Math.max(distForHeight, distForWidth)))

  const viewDir = options.cameraPosition.clone().sub(options.cameraTarget)
  if (viewDir.lengthSq() < 1e-6) viewDir.set(0.28, 0.08, 1)
  viewDir.normalize()

  const position = center.clone().addScaledVector(viewDir, distance)
  const target = center.clone()

  const forward = target.clone().sub(position).normalize()
  const worldUp = new Vector3(0, 1, 0)
  const rightAxis = new Vector3().crossVectors(forward, worldUp)
  if (rightAxis.lengthSq() < 1e-6) rightAxis.set(1, 0, 0)
  rightAxis.normalize()
  const upAxis = new Vector3().crossVectors(rightAxis, forward).normalize()

  const worldHeight = 2 * distance * Math.tan(vFov / 2)
  const worldWidth = worldHeight * safeAspect
  const shiftY = worldHeight * (bottom / 2)
  const shiftX = worldWidth * (right / 2)
  target.addScaledVector(upAxis, -shiftY).addScaledVector(rightAxis, shiftX)
  position.addScaledVector(upAxis, -shiftY).addScaledVector(rightAxis, shiftX)

  return { position, target, distance }
}
