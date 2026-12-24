import { useEffect, useRef, type ComponentRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Vector3 } from 'three'
import type { CameraPresetId } from '../types'

const PRESETS: Record<CameraPresetId, { position: [number, number, number]; target: [number, number, number] }> = {
  anterior: { position: [0, 0.98, 3.05], target: [0, 0.88, 0] },
  posterior: { position: [0, 0.98, -3.05], target: [0, 0.88, 0] },
  left: { position: [3.05, 0.98, 0], target: [0, 0.88, 0] },
  right: { position: [-3.05, 0.98, 0], target: [0, 0.88, 0] },
  upper: { position: [0.32, 1.48, 1.55], target: [0, 1.32, 0] },
  lower: { position: [0.28, 0.52, 1.75], target: [0, 0.48, 0] },
  reset: { position: [1.55, 1.08, 2.75], target: [0, 0.88, 0] },
}

interface CameraRigProps {
  preset: CameraPresetId
  nonce: number
}

export function CameraRig({ preset, nonce }: CameraRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const { camera } = useThree()
  const animating = useRef(false)
  const goalPos = useRef(new Vector3(...PRESETS.reset.position))
  const goalTarget = useRef(new Vector3(...PRESETS.reset.target))

  useEffect(() => {
    const next = PRESETS[preset]
    goalPos.current.set(...next.position)
    goalTarget.current.set(...next.target)
    animating.current = true
  }, [preset, nonce])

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
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={0.7}
      maxDistance={5.5}
      target={[0, 0.95, 0]}
      onStart={() => {
        animating.current = false
      }}
    />
  )
}
