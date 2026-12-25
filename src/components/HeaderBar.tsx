import { useMemo, useRef, useState } from 'react'
import { MUSCLES } from '../data/muscles'
import { REGIONS } from '../types'
import { useApp } from '../context/AppContext'
import { getMuscleJournal } from '../lib/storage'

export function HeaderBar({ compact = false }: { compact?: boolean }) {
  const { journal, exportJournal, importJournal, anatomySex, setAnatomySex } = useApp()
  const [open, setOpen] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const stats = useMemo(() => {
    const learned = MUSCLES.filter((muscle) => getMuscleJournal(journal, muscle.id).status === 'learned').length
    const inProgress = MUSCLES.filter((muscle) => getMuscleJournal(journal, muscle.id).status === 'in_progress').length
    const percent = Math.round((learned / MUSCLES.length) * 100)
    const regions = REGIONS.map((region) => {
      const group = MUSCLES.filter((muscle) => muscle.region === region)
      const done = group.filter((muscle) => getMuscleJournal(journal, muscle.id).status === 'learned').length
      return { region, done, total: group.length, percent: Math.round((done / group.length) * 100) }
    })
    const recent = MUSCLES.flatMap((muscle) =>
      getMuscleJournal(journal, muscle.id).entries.map((entry) => ({
        muscle: muscle.name,
        ...entry,
      })),
    )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
    return { learned, inProgress, percent, regions, recent }
  }, [journal])

  return (
    <header className={compact ? 'header compact' : 'header'}>
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          CES
        </div>
        <div>
          <h1>CES Anatomy Journal</h1>
          {!compact && (
            <p>
              Multi-system 3D anatomy with a National Academy of Sports Medicine (NASM) Corrective Exercise
              Specialist (CES) muscle learning journal
            </p>
          )}
        </div>
      </div>

      <div className="sex-toggle" role="group" aria-label="Anatomy model" data-testid="sex-toggle">
        <button
          type="button"
          className={anatomySex === 'male' ? 'active' : ''}
          aria-pressed={anatomySex === 'male'}
          onClick={() => setAnatomySex('male')}
          data-testid="sex-male"
        >
          Male
        </button>
        <button
          type="button"
          className={anatomySex === 'female' ? 'active' : ''}
          aria-pressed={anatomySex === 'female'}
          onClick={() => setAnatomySex('female')}
          data-testid="sex-female"
        >
          Female
        </button>
      </div>

      <div className="progress-cluster">
        <button
          type="button"
          className="progress-summary"
          onClick={() => setOpen((value) => !value)}
          data-testid="progress-toggle"
        >
          <strong data-testid="progress-count">
            {compact ? `${stats.learned}/${MUSCLES.length}` : `${stats.learned}/${MUSCLES.length} learned`}
          </strong>
          <span data-testid="progress-percent">{stats.percent}%</span>
          <div className="progress-bar" aria-hidden="true">
            <span style={{ width: `${stats.percent}%` }} />
          </div>
        </button>
        <div className="header-actions">
          <button type="button" onClick={exportJournal} data-testid="export-json">
            {compact ? 'Export' : 'Export JSON'}
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} data-testid="import-json">
            {compact ? 'Import' : 'Import JSON'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            data-testid="import-file"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              try {
                await importJournal(file)
                setImportError(null)
              } catch {
                setImportError('Could not import that JSON file.')
              }
            }}
          />
        </div>
      </div>

      {open && (
        <div className="progress-drawer" data-testid="progress-breakdown">
          <div>
            <h2>Region progress</h2>
            <ul className="region-progress">
              {stats.regions.map((item) => (
                <li key={item.region}>
                  <span>{item.region}</span>
                  <span>
                    {item.done}/{item.total}
                  </span>
                  <div className="progress-bar">
                    <span style={{ width: `${item.percent}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="muted">
              {stats.inProgress} in progress · {MUSCLES.length - stats.learned - stats.inProgress} not started
            </p>
          </div>
          <div>
            <h2>Recent journal log</h2>
            {stats.recent.length === 0 ? (
              <p className="muted">No journal entries yet. Select a muscle and add a dated note.</p>
            ) : (
              <ul className="recent-log">
                {stats.recent.map((entry) => (
                  <li key={entry.id}>
                    <strong>{entry.muscle}</strong>
                    <time>{new Date(entry.createdAt).toLocaleString()}</time>
                    <p>{entry.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {importError && <p className="import-error">{importError}</p>}
    </header>
  )
}
