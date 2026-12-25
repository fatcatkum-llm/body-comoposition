import { useEffect, useRef, type ComponentRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { PerspectiveCamera, Vector3 } from 'three'
import { useApp } from '../context/AppContext'
import { framedPresetPose, framedStructurePose, framingPadding } from '../three/cameraFraming'
import type { CameraPresetId } from '../types'

interface CameraRigProps {
  preset: CameraPresetId
  nonce: number
}

export function CameraRig({ preset, nonce }: CameraRigProps) {
  const { selectedId, selectionFocus, inspectorOcclusion } = useApp()
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const { camera, size } = useThree()
  const animating = useRef(false)
  const userAdjusted = useRef(false)
  const ignoreControlStart = useRef(false)
  const goalPos = useRef(new Vector3())
  const goalTarget = useRef(new Vector3())
  const lastFitDistance = useRef(0)
  const lastSize = useRef({ width: 0, height: 0 })
  const lastFocusKey = useRef('')

  const syncProjection = () => {
    const perspective = camera as PerspectiveCamera
    const aspect = size.width / Math.max(size.height, 1)
    if (perspective.isPerspectiveCamera) {
      perspective.aspect = aspect
      perspective.updateProjectionMatrix()
    }
    return { perspective, aspect }
  }

  const framedPose = (nextPreset: CameraPresetId) => {
    const { perspective, aspect } = syncProjection()
    const padding = framingPadding(size.width, size.height)
    return framedPresetPose(nextPreset, perspective.fov ?? 38, aspect, padding)
  }

  const currentTarget = () => controlsRef.current?.target ?? goalTarget.current

  const applyPose = (
    pose: { position: Vector3; target: Vector3; distance: number },
    animate: boolean,
  ) => {
    goalPos.current.copy(pose.position)
    goalTarget.current.copy(pose.target)
    lastFitDistance.current = pose.distance
    ignoreControlStart.current = true
    if (!animate) {
      camera.position.copy(pose.position)
      const controls = controlsRef.current
      if (controls) {
        controls.target.copy(pose.target)
        controls.update()
      } else {
        camera.lookAt(pose.target)
      }
      animating.current = false
      return
    }
    animating.current = true
  }

  const applyFraming = (nextPreset: CameraPresetId, animate: boolean) => {
    applyPose(framedPose(nextPreset), animate)
  }

  const applyStructureFocus = (animate: boolean) => {
    if (!selectionFocus) return false
    const { perspective, aspect } = syncProjection()
    const pose = framedStructurePose({
      bounds: selectionFocus,
      fovDeg: perspective.fov ?? 38,
      aspect,
      cameraPosition: camera.position,
      cameraTarget: currentTarget(),
      occlusion: inspectorOcclusion,
    })
    applyPose(pose, animate)
    return true
  }

  useEffect(() => {
    userAdjusted.current = false
    lastFocusKey.current = ''
    applyFraming(preset, true)
  }, [preset, nonce, camera])

  useEffect(() => {
    if (!selectedId || !selectionFocus) {
      lastFocusKey.current = ''
      return
    }
    const focusKey = [
      selectedId,
      selectionFocus.min.join(','),
      selectionFocus.max.join(','),
      inspectorOcclusion.bottom.toFixed(3),
      inspectorOcclusion.right.toFixed(3),
    ].join('|')
    if (focusKey === lastFocusKey.current) return
    lastFocusKey.current = focusKey
    userAdjusted.current = false
    applyStructureFocus(true)
  }, [selectedId, selectionFocus, inspectorOcclusion, camera, size.width, size.height])

  useEffect(() => {
    syncProjection()

    const sizeChanged =
      lastSize.current.width !== size.width || lastSize.current.height !== size.height
    lastSize.current = { width: size.width, height: size.height }
    if (!sizeChanged || size.width < 2 || size.height < 2) return

    if (selectedId && selectionFocus) {
      if (!userAdjusted.current) applyStructureFocus(true)
      return
    }

    const pose = framedPose(preset)
    if (!userAdjusted.current) {
      goalPos.current.copy(pose.position)
      goalTarget.current.copy(pose.target)
      lastFitDistance.current = pose.distance
      ignoreControlStart.current = true
      animating.current = true
      return
    }

    const controls = controlsRef.current
    const target = controls?.target ?? goalTarget.current
    const offset = camera.position.clone().sub(target)
    const previousFit = lastFitDistance.current || offset.length()
    const scale = pose.distance / Math.max(previousFit, 0.001)
    offset.multiplyScalar(scale)
    camera.position.copy(target).add(offset)
    lastFitDistance.current = pose.distance
    ignoreControlStart.current = true
    controls?.update()
  }, [camera, preset, selectedId, selectionFocus, size.height, size.width])

  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!controls || !animating.current) return
    const alpha = 1 - Math.exp(-delta * 6)
    camera.position.lerp(goalPos.current, alpha)
    controls.target.lerp(goalTarget.current, alpha)
    controls.update()
    if (
      camera.position.distanceTo(goalPos.current) < 0.01 &&
      controls.target.distanceTo(goalTarget.current) < 0.01
    ) {
      camera.position.copy(goalPos.current)
      controls.target.copy(goalTarget.current)
      controls.update()
      animating.current = false
      ignoreControlStart.current = false
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={0.7}
      maxDistance={9}
      target={[0, 0.95, 0]}
      onStart={() => {
        if (ignoreControlStart.current || animating.current) return
        animating.current = false
        userAdjusted.current = true
      }}
    />
  )
}
