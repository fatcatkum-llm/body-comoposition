import type { SyndromeInfo } from '../types'

export const SYNDROMES: SyndromeInfo[] = [
  {
    id: 'upperCrossed',
    name: 'Upper Crossed Syndrome',
    shortName: 'Upper Crossed',
    summary:
      'A National Academy of Sports Medicine (NASM) postural distortion pattern marked by forward head posture and rounded shoulders. Tight, overactive neck and chest tissues cross with lengthened, underactive deep neck flexors and scapular stabilizers.',
    ohsaSigns: [
      'Head migrates forward',
      'Shoulder elevation',
      'Arms fall forward',
      'Excessive forward lean (when coupled with other compensations)',
    ],
  },
  {
    id: 'lowerCrossed',
    name: 'Lower Crossed Syndrome',
    shortName: 'Lower Crossed',
    summary:
      'An NASM postural distortion pattern marked by anterior pelvic tilt and increased lumbar lordosis. Overactive hip flexors and lumbar extensors cross with underactive abdominals and gluteal stabilizers.',
    ohsaSigns: [
      'Low back arches',
      'Excessive forward lean',
      'Arms fall forward',
    ],
  },
  {
    id: 'pronation',
    name: 'Pronation Distortion Syndrome',
    shortName: 'Pronation Distortion',
    summary:
      'An NASM postural distortion pattern marked by foot pronation, knee valgus, and internal rotation at the hip. Overactive lateral leg, adductor, and hip flexor tissues cross with underactive foot, knee, and hip stabilizers.',
    ohsaSigns: [
      'Feet flatten / turn out',
      'Knees move inward',
    ],
  },
]

export function getSyndrome(id: SyndromeInfo['id']): SyndromeInfo {
  const found = SYNDROMES.find((item) => item.id === id)
  if (!found) {
    throw new Error(`Unknown syndrome: ${id}`)
  }
  return found
}
