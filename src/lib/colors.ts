import type { LearningStatus, Muscle, SyndromeId, ViewMode } from '../types'

export const STATUS_LABEL: Record<LearningStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  learned: 'Learned',
}

export function muscleColor(options: {
  muscle: Muscle
  viewMode: ViewMode
  status: LearningStatus
  syndrome: SyndromeId
  selected: boolean
  hovered: boolean
}): { color: string; emissive: string; emissiveIntensity: number } {
  const { muscle, viewMode, status, syndrome, selected, hovered } = options
  let color = muscle.layer === 'deep' ? '#8d3d3d' : '#c45448'

  if (viewMode === 'progress') {
    if (status === 'learned') color = '#059669'
    else if (status === 'in_progress') color = '#d97706'
    else color = '#7b8794'
  }

  if (viewMode === 'ces') {
    const role = muscle.syndromes[syndrome]
    if (role === 'overactive') color = '#dc2626'
    else if (role === 'underactive') color = '#2563eb'
    else color = '#94a3b8'
  }

  if (selected) {
    return { color, emissive: '#38bdf8', emissiveIntensity: 0.55 }
  }
  if (hovered) {
    return { color, emissive: '#f8fafc', emissiveIntensity: 0.28 }
  }
  return { color, emissive: '#000000', emissiveIntensity: 0 }
}
