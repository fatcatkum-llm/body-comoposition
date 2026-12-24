import { SYNDROMES } from '../data/syndromes'
import { getMuscle } from '../data/muscles'
import { getStructure, SYSTEM_LABEL } from '../data/anatomy'
import { useApp } from '../context/AppContext'
import { getMuscleJournal } from '../lib/storage'
import { STATUS_LABEL } from '../lib/colors'
import type { CameraPresetId, ViewMode } from '../types'

const PRESETS: { id: CameraPresetId; label: string }[] = [
  { id: 'anterior', label: 'Anterior' },
  { id: 'posterior', label: 'Posterior' },
  { id: 'left', label: 'Left Lateral' },
  { id: 'right', label: 'Right Lateral' },
  { id: 'upper', label: 'Upper Body' },
  { id: 'lower', label: 'Lower Body' },
  { id: 'reset', label: 'Reset View' },
]

const MODES: { id: ViewMode; label: string }[] = [
  { id: 'anatomy', label: 'Anatomy Mode' },
  { id: 'progress', label: 'Learning Progress Mode' },
  { id: 'ces', label: 'NASM CES Distortion Mode' },
]

export function ViewportHud() {
  const {
    viewMode,
    setViewMode,
    syndrome,
    setSyndrome,
    applyCameraPreset,
    hoveredId,
    journal,
    pointer,
  } = useApp()
  const hoveredMuscle = hoveredId ? getMuscle(hoveredId) : undefined
  const hoveredStructure = hoveredId ? getStructure(hoveredId) : undefined
  const hoveredStatus = hoveredMuscle ? getMuscleJournal(journal, hoveredMuscle.id).status : null

  return (
    <>
      <div className="hud hud-modes">
        {MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            className={viewMode === mode.id ? 'active' : ''}
            onClick={() => setViewMode(mode.id)}
            data-testid={`view-mode-${mode.id}`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {viewMode === 'ces' && (
        <div className="hud hud-syndromes" data-testid="syndrome-picker">
          {SYNDROMES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={syndrome === item.id ? 'active' : ''}
              onClick={() => setSyndrome(item.id)}
              data-testid={`syndrome-${item.id}`}
            >
              {item.shortName}
            </button>
          ))}
        </div>
      )}

      <div className="hud hud-presets">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyCameraPreset(preset.id)}
            data-testid={`preset-${preset.id}`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="hud hud-legend">
        {viewMode === 'anatomy' && (
          <span>Click a muscle, bone, organ, vessel, or nerve. Fade skin and muscles to inspect deeper systems.</span>
        )}
        {viewMode === 'progress' && (
          <>
            <span className="swatch learned" /> Learned
            <span className="swatch progress" /> In Progress
            <span className="swatch idle" /> Not Started
          </>
        )}
        {viewMode === 'ces' && (
          <>
            <span className="swatch over" /> Overactive
            <span className="swatch under" /> Underactive
            <span className="swatch idle" /> Not listed for this pattern
          </>
        )}
      </div>

      {hoveredStructure && (
        <div
          className="tooltip"
          style={{ left: pointer.x + 14, top: pointer.y + 16 }}
          data-testid="muscle-tooltip"
        >
          <strong>{hoveredStructure.name}</strong>
          <span>
            {hoveredMuscle && hoveredStatus
              ? STATUS_LABEL[hoveredStatus]
              : SYSTEM_LABEL[hoveredStructure.system]}
          </span>
        </div>
      )}
    </>
  )
}
