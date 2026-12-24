import { MUSCLES } from '../data/muscles'
import type { JournalState, LearningStatus, MuscleJournal } from '../types'

export const STORAGE_KEY = 'nasm-ces-muscle-journal-v1'

export const DEFAULT_MUSCLE_JOURNAL: MuscleJournal = {
  status: 'not_started',
  confidence: 1,
  notes: '',
  entries: [],
}

export function createEmptyJournal(): JournalState {
  const muscles: Record<string, MuscleJournal> = {}
  for (const muscle of MUSCLES) {
    muscles[muscle.id] = { ...DEFAULT_MUSCLE_JOURNAL, entries: [] }
  }
  return { version: 1, muscles }
}

function isStatus(value: unknown): value is LearningStatus {
  return value === 'not_started' || value === 'in_progress' || value === 'learned'
}

function sanitizeMuscleJournal(value: unknown): MuscleJournal {
  if (!value || typeof value !== 'object') {
    return { ...DEFAULT_MUSCLE_JOURNAL, entries: [] }
  }
  const record = value as Record<string, unknown>
  const confidenceRaw = typeof record.confidence === 'number' ? record.confidence : 1
  const entries = Array.isArray(record.entries)
    ? record.entries
        .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === 'object')
        .map((entry) => ({
          id: typeof entry.id === 'string' ? entry.id : crypto.randomUUID(),
          createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : new Date().toISOString(),
          text: typeof entry.text === 'string' ? entry.text : '',
        }))
        .filter((entry) => entry.text.trim().length > 0)
    : []

  return {
    status: isStatus(record.status) ? record.status : 'not_started',
    confidence: Math.min(5, Math.max(1, Math.round(confidenceRaw))),
    notes: typeof record.notes === 'string' ? record.notes : '',
    entries,
  }
}

export function sanitizeJournal(value: unknown): JournalState {
  const empty = createEmptyJournal()
  if (!value || typeof value !== 'object') {
    return empty
  }
  const record = value as Record<string, unknown>
  const musclesRaw =
    record.muscles && typeof record.muscles === 'object'
      ? (record.muscles as Record<string, unknown>)
      : record

  for (const muscle of MUSCLES) {
    empty.muscles[muscle.id] = sanitizeMuscleJournal(musclesRaw[muscle.id])
  }
  return empty
}

export function loadJournal(): JournalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return createEmptyJournal()
    }
    return sanitizeJournal(JSON.parse(raw) as unknown)
  } catch {
    return createEmptyJournal()
  }
}

export function saveJournal(state: JournalState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function downloadJournal(state: JournalState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `nasm-ces-muscle-journal-${new Date().toISOString().slice(0, 10)}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

export function getMuscleJournal(state: JournalState, muscleId: string): MuscleJournal {
  return state.muscles[muscleId] ?? { ...DEFAULT_MUSCLE_JOURNAL, entries: [] }
}
