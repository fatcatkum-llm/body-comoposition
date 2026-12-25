import {
  type BufferGeometry,
  MeshStandardMaterial,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import type { AnatomyStructure, LearningStatus, SyndromeId, ViewMode } from '../types'
import { getMuscle } from '../data/muscles'
import { muscleColor } from '../lib/colors'

const ORGAN_COLORS: Record<string, string> = {
  'organ-brain': '#d7a3b0',
  'organ-heart': '#b4232c',
  'organ-liver': '#8a3d32',
  'organ-stomach': '#d8a07a',
  'organ-left-lung': '#e3a0a8',
  'organ-right-lung': '#de9aa3',
  'organ-trachea': '#e7c7b4',
  'organ-left-kidney': '#8f3b3b',
  'organ-right-kidney': '#8f3b3b',
  'organ-small-intestine': '#d7b08a',
  'organ-large-intestine': '#c9956c',
  'organ-uterus': '#c45c6a',
  'organ-ovary-left': '#d4848c',
  'organ-ovary-right': '#d4848c',
  'organ-fallopian-tubes': '#d9a0a4',
  'organ-vagina': '#c97880',
  'organ-bladder': '#d7c48a',
  'organ-breast-left': '#e0a090',
  'organ-breast-right': '#e0a090',
}

export function fiberAxis(geometry: BufferGeometry): Vector3 {
  geometry.computeBoundingBox()
  const size = new Vector3()
  geometry.boundingBox?.getSize(size)
  if (size.x >= size.y && size.x >= size.z) return new Vector3(0, 1, 0)
  if (size.z >= size.y) return new Vector3(1, 0, 0)
  return new Vector3(1, 0, 0)
}

export function createAnatomyMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: '#c45448',
    roughness: 0.46,
    metalness: 0.04,
    transparent: true,
    opacity: 1,
  })
}

export function applyFiberDetail(material: MeshStandardMaterial, axis: Vector3, strength: number) {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uFiberAxis = { value: axis }
    shader.uniforms.uFiberStrength = { value: strength }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFiberPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFiberPos = transformed;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vFiberPos;\nuniform vec3 uFiberAxis;\nuniform float uFiberStrength;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float fiber = sin(dot(vFiberPos, normalize(uFiberAxis)) * 165.0);
         float grain = sin(dot(vFiberPos, normalize(uFiberAxis + vec3(0.35, 0.15, 0.55))) * 42.0);
         diffuseColor.rgb *= 1.0 - uFiberStrength + uFiberStrength * (0.86 + 0.14 * fiber) * (0.96 + 0.04 * grain);`,
      )
  }
  material.customProgramCacheKey = () => `fiber-${strength.toFixed(2)}`
  material.needsUpdate = true
}

export function structureAppearance(options: {
  structure: AnatomyStructure
  viewMode: ViewMode
  status: LearningStatus
  syndrome: SyndromeId
  selected: boolean
  hovered: boolean
}): { color: string; emissive: string; emissiveIntensity: number; roughness: number; metalness: number } {
  const { structure, viewMode, status, syndrome, selected, hovered } = options
  const muscle = getMuscle(structure.id)
  if (muscle) {
    const colors = muscleColor({ muscle, viewMode, status, syndrome, selected, hovered })
    return { ...colors, roughness: 0.42, metalness: 0.03 }
  }

  let color = '#d9c7a4'
  let roughness = 0.5
  let metalness = 0.04

  if (structure.system === 'skin') {
    color = '#e4b9a4'
    roughness = 0.58
  } else if (structure.system === 'connective') {
    color = '#efe4c8'
    roughness = 0.38
  } else if (structure.system === 'skeleton') {
    color = '#f0e6d2'
    roughness = 0.4
    metalness = 0.06
  } else if (structure.system === 'organs') {
    color = ORGAN_COLORS[structure.id] ?? '#c9847a'
    roughness = 0.48
  } else if (structure.system === 'cardiovascular') {
    color = structure.id.includes('vein') || structure.name.toLowerCase().includes('vein') || structure.id.includes('svc') || structure.id.includes('ivc')
      ? '#2f5fbf'
      : '#c81e3a'
    roughness = 0.34
    metalness = 0.08
  } else if (structure.system === 'nervous') {
    color = structure.id === 'organ-brain' ? '#d7a3b0' : '#f0c419'
    roughness = 0.36
    metalness = 0.05
  }

  if (selected) return { color, emissive: '#38bdf8', emissiveIntensity: 0.5, roughness, metalness }
  if (hovered) return { color, emissive: '#f8fafc', emissiveIntensity: 0.24, roughness, metalness }
  return { color, emissive: '#000000', emissiveIntensity: 0, roughness, metalness }
}
