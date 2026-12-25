export const REGIONS = [
  'Neck & Cervical',
  'Shoulder & Upper Back',
  'Arms',
  'Core & Trunk',
  'Hip & Glutes',
  'Thigh & Knee',
  'Lower Leg & Foot',
] as const

export type MuscleRegion = (typeof REGIONS)[number]

export type MuscleLayer = 'superficial' | 'deep'

export type LearningStatus = 'not_started' | 'in_progress' | 'learned'

export type ViewMode = 'anatomy' | 'progress' | 'ces'

export type SyndromeId = 'upperCrossed' | 'lowerCrossed' | 'pronation'

export type SyndromeRole = 'overactive' | 'underactive'

export type CameraPresetId =
  | 'anterior'
  | 'posterior'
  | 'left'
  | 'right'
  | 'upper'
  | 'lower'
  | 'reset'

export type LayerId =
  | 'skin'
  | 'superficial'
  | 'deep'
  | 'connective'
  | 'skeleton'
  | 'organs'
  | 'cardiovascular'
  | 'nervous'

export type AnatomySystem =
  | 'skin'
  | 'muscle'
  | 'connective'
  | 'skeleton'
  | 'organs'
  | 'cardiovascular'
  | 'nervous'

export type CatalogFocus = 'ces' | 'all'

export type AnatomySex = 'male' | 'female'

export interface AnatomyStructure {
  id: string
  name: string
  system: AnatomySystem
  layer: LayerId
  region: string
  notes: string
}

export interface ContinuumNotes {
  inhibit: string
  lengthen: string
  activate: string
  integrate: string
}

export interface Muscle {
  id: string
  name: string
  latinName: string
  region: MuscleRegion
  layer: MuscleLayer
  origin: string
  insertion: string
  concentricAction: string
  stabilizationRole: string
  cesTendency: string
  ohsaCompensations: string[]
  continuum: ContinuumNotes
  syndromes: Partial<Record<SyndromeId, SyndromeRole>>
}

export interface JournalEntry {
  id: string
  createdAt: string
  text: string
}

export interface MuscleJournal {
  status: LearningStatus
  confidence: number
  notes: string
  entries: JournalEntry[]
}

export interface JournalState {
  version: 1
  muscles: Record<string, MuscleJournal>
}

export interface LayerSettings {
  opacity: Record<LayerId, number>
  visible: Record<LayerId, boolean>
}

export interface SyndromeInfo {
  id: SyndromeId
  name: string
  shortName: string
  summary: string
  ohsaSigns: string[]
}
