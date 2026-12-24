import { LeftPanel } from './LeftPanel'
import { CAMERA_PRESET_BUTTONS } from './ViewportHud'
import { useApp } from '../context/AppContext'

export type PhoneSheetId = 'layers' | 'muscles' | 'views'

interface PhoneDockProps {
  sheet: PhoneSheetId | null
  onToggle: (sheet: PhoneSheetId) => void
  onClose: () => void
}

const PILLS: { id: PhoneSheetId; label: string }[] = [
  { id: 'layers', label: 'Layers' },
  { id: 'muscles', label: 'Muscles' },
  { id: 'views', label: 'Views' },
]

export function PhoneDock({ sheet, onToggle, onClose }: PhoneDockProps) {
  const { applyCameraPreset } = useApp()

  return (
    <>
      <div className="phone-dock" data-testid="phone-dock">
        {PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            className={sheet === pill.id ? 'active' : ''}
            onClick={() => onToggle(pill.id)}
            data-testid={`phone-pill-${pill.id}`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {sheet && (
        <div className="phone-sheet-layer">
          <button
            type="button"
            className="sheet-backdrop"
            aria-label="Close panel"
            onClick={onClose}
            data-testid="phone-sheet-backdrop"
          />
          <section className="bottom-sheet phone-sheet" data-testid={`phone-sheet-${sheet}`}>
            <div className="sheet-handle" aria-hidden="true" />
            <div className="drawer-head">
              <h2>{sheet === 'layers' ? 'Anatomical layers' : sheet === 'muscles' ? 'Muscles' : 'Camera views'}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Close panel"
                data-testid="phone-sheet-close"
              >
                ×
              </button>
            </div>
            {sheet === 'layers' && <LeftPanel mode="layers" />}
            {sheet === 'muscles' && <LeftPanel mode="muscles" />}
            {sheet === 'views' && (
              <div className="views-grid" data-testid="phone-views-grid">
                {CAMERA_PRESET_BUTTONS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyCameraPreset(preset.id)
                      onClose()
                    }}
                    data-testid={`preset-${preset.id}`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )
}
