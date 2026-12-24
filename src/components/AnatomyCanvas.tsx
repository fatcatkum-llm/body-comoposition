import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Html } from '@react-three/drei'
import { CameraRig } from './CameraRig'
import { HumanModel } from './HumanModel'
import { useApp } from '../context/AppContext'

function Loader() {
  return (
    <Html center>
      <div className="model-loader">Loading anatomical model…</div>
    </Html>
  )
}

export function AnatomyCanvas() {
  const {
    layers,
    selectedId,
    hoveredId,
    viewMode,
    syndrome,
    journal,
    cameraPreset,
    cameraNonce,
    setHoveredId,
    setSelectedId,
  } = useApp()

  return (
    <Canvas
      shadows
      camera={{ position: [1.55, 1.08, 2.75], fov: 38, near: 0.1, far: 40 }}
      style={{ width: '100%', height: '100%', touchAction: 'none' }}
      onPointerMissed={() => setSelectedId(null)}
      data-testid="anatomy-canvas"
      gl={{ antialias: true }}
      dpr={[1, 2]}
      resize={{ scroll: false, debounce: 0 }}
    >
      <color attach="background" args={['#c5d0dc']} />
      <hemisphereLight args={['#f8fafc', '#7c8b9a', 0.62]} />
      <ambientLight intensity={0.22} />
      <directionalLight
        position={[2.6, 4.4, 2.8]}
        intensity={1.55}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <directionalLight position={[-2.8, 2.2, 1.4]} intensity={0.42} />
      <directionalLight position={[0.4, 2.8, -3.2]} intensity={0.55} />
      <Suspense fallback={<Loader />}>
        <HumanModel
          layers={layers}
          selectedId={selectedId}
          hoveredId={hoveredId}
          viewMode={viewMode}
          syndrome={syndrome}
          journal={journal}
          onHover={setHoveredId}
          onSelect={setSelectedId}
        />
      </Suspense>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[0.95, 64]} />
        <meshStandardMaterial color="#b7c3d0" roughness={0.92} />
      </mesh>
      <ContactShadows position={[0, 0.001, 0]} opacity={0.38} scale={4.4} blur={2.6} far={2.2} />
      <CameraRig preset={cameraPreset} nonce={cameraNonce} />
    </Canvas>
  )
}
