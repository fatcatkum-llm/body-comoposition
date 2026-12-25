import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ANATOMY_STRUCTURES } from '../data/anatomyCatalog'
import { getStructure, isStructureAvailable } from '../data/anatomy'
import { MUSCLES } from '../data/muscles'
import {
  createEmptyJournal,
  downloadJournal,
  getMuscleJournal,
  loadJournal,
  sanitizeJournal,
  saveJournal,
} from '../lib/storage'
import type { StructureFocusBounds, ViewportOcclusion } from '../three/cameraFraming'
import type {
  AnatomySex,
  AnatomySystem,
  CameraPresetId,
  CatalogFocus,
  JournalState,
  LayerId,
  LayerSettings,
  LearningStatus,
  MuscleJournal,
  SyndromeId,
  ViewMode,
} from '../types'

interface AppContextValue {
  journal: JournalState
  selectedId: string | null
  hoveredId: string | null
  viewMode: ViewMode
  syndrome: SyndromeId
  layers: LayerSettings
  cameraPreset: CameraPresetId
  cameraNonce: number
  search: string
  regionFilter: string
  statusFilter: string
  syndromeFilter: string
  catalogFocus: CatalogFocus
  systemFilter: string
  pointer: { x: number; y: number }
  inspectorCollapsed: boolean
  selectionFocus: StructureFocusBounds | null
  inspectorOcclusion: ViewportOcclusion
  anatomySex: AnatomySex
  setAnatomySex: (sex: AnatomySex) => void
  setSelectedId: (id: string | null) => void
  setInspectorCollapsed: (collapsed: boolean) => void
  setSelectionFocus: (bounds: StructureFocusBounds | null) => void
  setInspectorOcclusion: (occlusion: ViewportOcclusion) => void
  setHoveredId: (id: string | null) => void
  setViewMode: (mode: ViewMode) => void
  setSyndrome: (id: SyndromeId) => void
  setLayerOpacity: (id: LayerId, value: number) => void
  toggleLayer: (id: LayerId) => void
  revealInternals: () => void
  applyCameraPreset: (id: CameraPresetId) => void
  setSearch: (value: string) => void
  setRegionFilter: (value: string) => void
  setStatusFilter: (value: string) => void
  setSyndromeFilter: (value: string) => void
  setCatalogFocus: (value: CatalogFocus) => void
  setSystemFilter: (value: string) => void
  setPointer: (x: number, y: number) => void
  updateMuscle: (id: string, patch: Partial<MuscleJournal>) => void
  addEntry: (id: string, text: string) => void
  deleteEntry: (id: string, entryId: string) => void
  exportJournal: () => void
  importJournal: (file: File) => Promise<void>
  resetJournal: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

const DEFAULT_LAYERS: LayerSettings = {
  opacity: {
    skin: 0.12,
    superficial: 1,
    deep: 0.95,
    connective: 0.28,
    skeleton: 0,
    organs: 1,
    cardiovascular: 1,
    nervous: 1,
  },
  visible: {
    skin: true,
    superficial: true,
    deep: true,
    connective: true,
    skeleton: true,
    organs: true,
    cardiovascular: true,
    nervous: true,
  },
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [journal, setJournal] = useState<JournalState>(() => loadJournal())
  const [selectedId, setSelectedIdState] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('anatomy')
  const [syndrome, setSyndrome] = useState<SyndromeId>('upperCrossed')
  const [layers, setLayers] = useState<LayerSettings>(DEFAULT_LAYERS)
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('reset')
  const [cameraNonce, setCameraNonce] = useState(0)
  const [search, setSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [syndromeFilter, setSyndromeFilter] = useState('all')
  const [catalogFocus, setCatalogFocus] = useState<CatalogFocus>('ces')
  const [systemFilter, setSystemFilter] = useState('all')
  const [pointer, setPointerState] = useState({ x: 0, y: 0 })
  const [inspectorCollapsed, setInspectorCollapsedState] = useState(true)
  const [selectionFocus, setSelectionFocusState] = useState<StructureFocusBounds | null>(null)
  const [inspectorOcclusion, setInspectorOcclusionState] = useState<ViewportOcclusion>({
    bottom: 0,
    right: 0,
  })
  const [anatomySex, setAnatomySexState] = useState<AnatomySex>('male')

  useEffect(() => {
    saveJournal(journal)
  }, [journal])

  const setPointer = useCallback((x: number, y: number) => {
    setPointerState({ x, y })
  }, [])

  const setLayerOpacity = useCallback((id: LayerId, value: number) => {
    setLayers((prev) => ({
      ...prev,
      opacity: { ...prev.opacity, [id]: value },
      visible: { ...prev.visible, [id]: value > 0 ? true : prev.visible[id] },
    }))
  }, [])

  const toggleLayer = useCallback((id: LayerId) => {
    setLayers((prev) => ({
      ...prev,
      visible: { ...prev.visible, [id]: !prev.visible[id] },
    }))
  }, [])

  const revealInternals = useCallback(() => {
    setLayers({
      opacity: {
        skin: 0,
        superficial: 0,
        deep: 0,
        connective: 0.18,
        skeleton: 1,
        organs: 1,
        cardiovascular: 1,
        nervous: 1,
      },
      visible: {
        skin: true,
        superficial: true,
        deep: true,
        connective: true,
        skeleton: true,
        organs: true,
        cardiovascular: true,
        nervous: true,
      },
    })
  }, [])

  const setInspectorCollapsed = useCallback((collapsed: boolean) => {
    setInspectorCollapsedState(collapsed)
  }, [])

  const setSelectionFocus = useCallback((bounds: StructureFocusBounds | null) => {
    setSelectionFocusState(bounds)
  }, [])

  const setInspectorOcclusion = useCallback((occlusion: ViewportOcclusion) => {
    setInspectorOcclusionState((prev) =>
      prev.bottom === occlusion.bottom && prev.right === occlusion.right ? prev : occlusion,
    )
  }, [])

  const setAnatomySex = useCallback((sex: AnatomySex) => {
    setAnatomySexState(sex)
    setSelectedIdState((current) => {
      if (!current || isStructureAvailable(current, sex)) return current
      setInspectorCollapsedState(true)
      setSelectionFocusState(null)
      return null
    })
    setHoveredId(null)
    setCameraNonce((value) => value + 1)
  }, [])

  const setSelectedId = useCallback((id: string | null) => {
    setSelectedIdState(id)
    if (!id) {
      setInspectorCollapsedState(true)
      setSelectionFocusState(null)
      return
    }
    const structure = getStructure(id)
    if (!structure) return
    setLayers((prev) => {
      if (prev.visible[structure.layer] && prev.opacity[structure.layer] >= 0.35) return prev
      return {
        ...prev,
        visible: { ...prev.visible, [structure.layer]: true },
        opacity: {
          ...prev.opacity,
          [structure.layer]: Math.max(prev.opacity[structure.layer], 0.85),
        },
      }
    })
    if (structure.system !== 'muscle') setCatalogFocus('all')
  }, [])

  const applyCameraPreset = useCallback((id: CameraPresetId) => {
    setCameraPreset(id)
    setCameraNonce((value) => value + 1)
  }, [])

  const updateMuscle = useCallback((id: string, patch: Partial<MuscleJournal>) => {
    setJournal((prev) => {
      const current = getMuscleJournal(prev, id)
      return {
        ...prev,
        muscles: {
          ...prev.muscles,
          [id]: { ...current, ...patch },
        },
      }
    })
  }, [])

  const addEntry = useCallback((id: string, text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    setJournal((prev) => {
      const current = getMuscleJournal(prev, id)
      return {
        ...prev,
        muscles: {
          ...prev.muscles,
          [id]: {
            ...current,
            entries: [
              {
                id: crypto.randomUUID(),
                createdAt: new Date().toISOString(),
                text: trimmed,
              },
              ...current.entries,
            ],
          },
        },
      }
    })
  }, [])

  const deleteEntry = useCallback((id: string, entryId: string) => {
    setJournal((prev) => {
      const current = getMuscleJournal(prev, id)
      return {
        ...prev,
        muscles: {
          ...prev.muscles,
          [id]: {
            ...current,
            entries: current.entries.filter((entry) => entry.id !== entryId),
          },
        },
      }
    })
  }, [])

  const exportJournal = useCallback(() => {
    downloadJournal(journal)
  }, [journal])

  const importJournal = useCallback(async (file: File) => {
    const text = await file.text()
    const parsed = JSON.parse(text) as unknown
    setJournal(sanitizeJournal(parsed))
  }, [])

  const resetJournal = useCallback(() => {
    setJournal(createEmptyJournal())
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      journal,
      selectedId,
      hoveredId,
      viewMode,
      syndrome,
      layers,
      cameraPreset,
      cameraNonce,
      search,
      regionFilter,
      statusFilter,
      syndromeFilter,
      catalogFocus,
      systemFilter,
      pointer,
      inspectorCollapsed,
      selectionFocus,
      inspectorOcclusion,
      anatomySex,
      setAnatomySex,
      setSelectedId,
      setInspectorCollapsed,
      setSelectionFocus,
      setInspectorOcclusion,
      setHoveredId,
      setViewMode,
      setSyndrome,
      setLayerOpacity,
      toggleLayer,
      revealInternals,
      applyCameraPreset,
      setSearch,
      setRegionFilter,
      setStatusFilter,
      setSyndromeFilter,
      setCatalogFocus,
      setSystemFilter,
      setPointer,
      updateMuscle,
      addEntry,
      deleteEntry,
      exportJournal,
      importJournal,
      resetJournal,
    }),
    [
      journal,
      selectedId,
      hoveredId,
      viewMode,
      syndrome,
      layers,
      cameraPreset,
      cameraNonce,
      search,
      regionFilter,
      statusFilter,
      syndromeFilter,
      catalogFocus,
      systemFilter,
      pointer,
      inspectorCollapsed,
      selectionFocus,
      inspectorOcclusion,
      anatomySex,
      setAnatomySex,
      setSelectedId,
      setInspectorCollapsed,
      setSelectionFocus,
      setInspectorOcclusion,
      setPointer,
      setLayerOpacity,
      toggleLayer,
      revealInternals,
      applyCameraPreset,
      updateMuscle,
      addEntry,
      deleteEntry,
      exportJournal,
      importJournal,
      resetJournal,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext)
  if (!value) {
    throw new Error('useApp must be used within AppProvider')
  }
  return value
}

export function useFilteredMuscles() {
  const { journal, search, regionFilter, statusFilter, syndromeFilter } = useApp()
  return useMemo(() => {
    const query = search.trim().toLowerCase()
    return MUSCLES.filter((muscle) => {
      const record = getMuscleJournal(journal, muscle.id)
      if (regionFilter !== 'all' && muscle.region !== regionFilter) return false
      if (statusFilter !== 'all' && record.status !== (statusFilter as LearningStatus)) return false
      if (syndromeFilter !== 'all' && !muscle.syndromes[syndromeFilter as SyndromeId]) return false
      if (!query) return true
      return (
        muscle.name.toLowerCase().includes(query) ||
        muscle.latinName.toLowerCase().includes(query) ||
        muscle.region.toLowerCase().includes(query)
      )
    })
  }, [journal, search, regionFilter, statusFilter, syndromeFilter])
}

export function useFilteredStructures() {
  const { search, systemFilter, anatomySex } = useApp()
  return useMemo(() => {
    const query = search.trim().toLowerCase()
    return ANATOMY_STRUCTURES.map((structure) => getStructure(structure.id) ?? structure).filter((structure) => {
      if (!isStructureAvailable(structure.id, anatomySex)) return false
      if (systemFilter !== 'all' && structure.system !== (systemFilter as AnatomySystem)) return false
      if (!query) return true
      return (
        structure.name.toLowerCase().includes(query) ||
        structure.region.toLowerCase().includes(query) ||
        structure.system.toLowerCase().includes(query) ||
        structure.notes.toLowerCase().includes(query)
      )
    })
  }, [anatomySex, search, systemFilter])
}
