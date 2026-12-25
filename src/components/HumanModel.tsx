import { useEffect, useLayoutEffect, useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Outlines, useGLTF } from '@react-three/drei'
import {
  Box3,
  BufferGeometry,
  DoubleSide,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
} from 'three'
import { useApp } from '../context/AppContext'
import { getStructure } from '../data/anatomy'
import { getMuscleJournal } from '../lib/storage'
import {
  applyFiberDetail,
  createAnatomyMaterial,
  fiberAxis,
  structureAppearance,
} from '../three/anatomyMaterials'
import { meshRenderOpacity, meshTransparency } from '../three/selectionOpacity'
import type { JournalState, LayerSettings, SyndromeId, ViewMode } from '../types'

const MALE_MODEL_URL = `${import.meta.env.BASE_URL}models/anatomy.glb`
const FEMALE_MODEL_URL = `${import.meta.env.BASE_URL}models/anatomy-female.glb`
const CLICK_THROUGH = 0.38

interface PreparedMesh {
  id: string
  geometry: BufferGeometry
  material: MeshStandardMaterial
}

interface HumanModelProps {
  layers: LayerSettings
  selectedId: string | null
  hoveredId: string | null
  viewMode: ViewMode
  syndrome: SyndromeId
  journal: JournalState
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
}

function prepareMeshes(root: Group): PreparedMesh[] {
  root.updateMatrixWorld(true)
  const prepared: PreparedMesh[] = []
  root.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh || !mesh.geometry) return
    const id = mesh.name || mesh.parent?.name || ''
    if (!getStructure(id)) return
    const geometry = mesh.geometry.clone()
    geometry.applyMatrix4(mesh.matrixWorld)
    geometry.computeVertexNormals()
    const material = createAnatomyMaterial()
    const structure = getStructure(id)
    if (structure?.system === 'muscle') {
      applyFiberDetail(material, fiberAxis(geometry), 0.16)
    } else if (structure?.system === 'connective') {
      applyFiberDetail(material, fiberAxis(geometry), 0.08)
    }
    prepared.push({ id, geometry, material })
  })
  return prepared
}

function StructureMesh({
  item,
  opacity,
  selected,
  dimmed,
  hovered,
  viewMode,
  syndrome,
  journal,
  onHover,
  onSelect,
}: {
  item: PreparedMesh
  opacity: number
  selected: boolean
  dimmed: boolean
  hovered: boolean
  viewMode: ViewMode
  syndrome: SyndromeId
  journal: JournalState
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
}) {
  const structure = getStructure(item.id)
  const muscle = structure?.system === 'muscle'
  const selectedMuscle = Boolean(selected && muscle)

  useLayoutEffect(() => {
    if (!structure) return
    const record = muscle ? getMuscleJournal(journal, structure.id) : null
    const appearance = structureAppearance({
      structure,
      viewMode,
      status: record?.status ?? 'not_started',
      syndrome,
      selected,
      hovered,
    })
    const { transparent, depthWrite } = meshTransparency({
      opacity,
      selectedMuscle,
      dimmedMuscle: dimmed,
    })
    item.material.color.set(appearance.color)
    item.material.emissive.set(appearance.emissive)
    item.material.emissiveIntensity = appearance.emissiveIntensity
    item.material.roughness = appearance.roughness
    item.material.metalness = appearance.metalness
    item.material.opacity = opacity
    item.material.transparent = transparent
    item.material.depthWrite = depthWrite
    item.material.side = DoubleSide
    item.material.needsUpdate = true
  }, [
    dimmed,
    hovered,
    item.material,
    journal,
    muscle,
    opacity,
    selected,
    selectedMuscle,
    structure,
    syndrome,
    viewMode,
  ])

  if (!structure || opacity <= 0.02) return null

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    if (opacity < CLICK_THROUGH) return
    event.stopPropagation()
    onHover(item.id)
    document.body.style.cursor = 'pointer'
  }
  const handleOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    onHover(null)
    document.body.style.cursor = 'auto'
  }
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (opacity < CLICK_THROUGH) return
    event.stopPropagation()
    onSelect(item.id)
  }

  return (
    <mesh
      geometry={item.geometry}
      material={item.material}
      renderOrder={selectedMuscle ? 20 : dimmed ? 10 : 0}
      castShadow={opacity > 0.7 && !dimmed}
      receiveShadow
      raycast={opacity < CLICK_THROUGH ? () => undefined : undefined}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {(selected || hovered) && opacity >= CLICK_THROUGH && (
        <Outlines thickness={selected ? 2.6 : 1.4} color={selected ? '#38bdf8' : '#f8fafc'} />
      )}
    </mesh>
  )
}

export function HumanModel({
  layers,
  selectedId,
  hoveredId,
  viewMode,
  syndrome,
  journal,
  onHover,
  onSelect,
}: HumanModelProps) {
  const { anatomySex, setSelectionFocus } = useApp()
  const modelUrl = anatomySex === 'female' ? FEMALE_MODEL_URL : MALE_MODEL_URL
  const gltf = useGLTF(modelUrl)
  const meshes = useMemo(() => prepareMeshes(gltf.scene.clone(true) as Group), [gltf.scene])
  const selectedStructure = selectedId ? getStructure(selectedId) : undefined
  const muscleSelectionActive = selectedStructure?.system === 'muscle'

  useEffect(() => {
    if (!selectedId) {
      setSelectionFocus(null)
      return
    }
    const box = new Box3()
    let found = false
    for (const item of meshes) {
      if (item.id !== selectedId) continue
      item.geometry.computeBoundingBox()
      if (!item.geometry.boundingBox) continue
      if (!found) {
        box.copy(item.geometry.boundingBox)
        found = true
      } else {
        box.union(item.geometry.boundingBox)
      }
    }
    if (!found || box.isEmpty()) {
      setSelectionFocus(null)
      return
    }
    setSelectionFocus({
      min: [box.min.x, box.min.y, box.min.z],
      max: [box.max.x, box.max.y, box.max.z],
    })
  }, [meshes, selectedId, setSelectionFocus])

  return (
    <group>
      {meshes.map((item) => {
        const structure = getStructure(item.id)
        if (!structure) return null
        const selected = selectedId === item.id
        const dimmed = Boolean(muscleSelectionActive && structure.system === 'muscle' && !selected)
        const opacity = meshRenderOpacity({
          layers,
          structure,
          selectedId,
          muscleSelectionActive,
        })
        return (
          <StructureMesh
            key={item.id}
            item={item}
            opacity={opacity}
            selected={selected}
            dimmed={dimmed}
            hovered={hoveredId === item.id}
            viewMode={viewMode}
            syndrome={syndrome}
            journal={journal}
            onHover={onHover}
            onSelect={onSelect}
          />
        )
      })}
    </group>
  )
}

useGLTF.preload(MALE_MODEL_URL)
