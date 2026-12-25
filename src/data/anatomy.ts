import { ANATOMY_STRUCTURES } from './anatomyCatalog'
import { getMuscle } from './muscles'
import type { AnatomySex, AnatomyStructure, AnatomySystem, LayerId } from '../types'

export const LAYER_CONTROLS: { id: LayerId; label: string }[] = [
  { id: 'skin', label: 'Skin / Body Surface' },
  { id: 'superficial', label: 'Superficial Muscles' },
  { id: 'deep', label: 'Deep Muscles' },
  { id: 'connective', label: 'Connective Tissue / Tendons & Ligaments' },
  { id: 'skeleton', label: 'Skeletal System / Bones' },
  { id: 'organs', label: 'Internal Organs' },
  { id: 'cardiovascular', label: 'Cardiovascular System' },
  { id: 'nervous', label: 'Nervous System' },
]

export const SYSTEM_LABEL: Record<AnatomySystem, string> = {
  skin: 'Skin / Body Surface',
  muscle: 'Muscular System',
  connective: 'Connective Tissue',
  skeleton: 'Skeletal System',
  organs: 'Internal Organs',
  cardiovascular: 'Cardiovascular System',
  nervous: 'Nervous System',
}

const STRUCTURE_BY_ID = new Map(ANATOMY_STRUCTURES.map((structure) => [structure.id, structure]))

export const FEMALE_ONLY_STRUCTURE_IDS = new Set([
  'organ-uterus',
  'organ-ovary-left',
  'organ-ovary-right',
  'organ-fallopian-tubes',
  'organ-vagina',
  'organ-bladder',
  'organ-breast-left',
  'organ-breast-right',
])

export function isStructureAvailable(id: string, sex: AnatomySex): boolean {
  if (FEMALE_ONLY_STRUCTURE_IDS.has(id)) return sex === 'female'
  return STRUCTURE_BY_ID.has(id)
}

export function getStructure(id: string): AnatomyStructure | undefined {
  const structure = STRUCTURE_BY_ID.get(id)
  if (!structure) return undefined
  const muscle = getMuscle(id)
  if (!muscle) return structure
  return {
    ...structure,
    name: muscle.name,
    region: muscle.region,
    notes: `${muscle.concentricAction} Origin: ${muscle.origin}. Insertion: ${muscle.insertion}.`,
  }
}

export function structureLabel(id: string): string {
  return getMuscle(id)?.name ?? getStructure(id)?.name ?? id
}
