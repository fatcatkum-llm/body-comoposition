import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { getStructure, SYSTEM_LABEL } from '../data/anatomy'
import { getMuscle } from '../data/muscles'
import { getSyndrome } from '../data/syndromes'
import { useApp } from '../context/AppContext'
import { getMuscleJournal } from '../lib/storage'
import { STATUS_LABEL } from '../lib/colors'
import type { LearningStatus } from '../types'

const STATUSES: LearningStatus[] = ['not_started', 'in_progress', 'learned']

function SheetHandle({
  collapsible,
  collapsed,
  onToggle,
}: {
  collapsible: boolean
  collapsed: boolean
  onToggle: () => void
}) {
  const startY = useRef<number | null>(null)

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    startY.current = event.clientY
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (startY.current == null) return
    const delta = event.clientY - startY.current
    startY.current = null
    if (Math.abs(delta) < 8) {
      onToggle()
      return
    }
    if (!collapsed && delta > 28) onToggle()
    if (collapsed && delta < -28) onToggle()
  }

  if (!collapsible) return null

  return (
    <button
      type="button"
      className="sheet-handle"
      aria-label={collapsed ? 'Expand inspector' : 'Minimise inspector'}
      data-testid="inspector-sheet-handle"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    />
  )
}

export function JournalDrawer({
  overlay = false,
  sheet = false,
  collapsible = false,
}: {
  overlay?: boolean
  sheet?: boolean
  collapsible?: boolean
}) {
  const {
    selectedId,
    setSelectedId,
    journal,
    updateMuscle,
    addEntry,
    deleteEntry,
    inspectorCollapsed,
    setInspectorCollapsed,
  } = useApp()
  const collapsed = Boolean(collapsible && inspectorCollapsed && selectedId)
  const drawerClass = [
    'journal-drawer',
    overlay ? 'overlay' : '',
    sheet ? 'sheet' : '',
    collapsible ? 'collapsible' : '',
    collapsed ? 'collapsed' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const [flashcard, setFlashcard] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [entryText, setEntryText] = useState('')
  const headerStartY = useRef<number | null>(null)
  const muscle = selectedId ? getMuscle(selectedId) : undefined
  const structure = selectedId ? getStructure(selectedId) : undefined
  const record = muscle ? getMuscleJournal(journal, muscle.id) : null

  const hidden = flashcard && !revealed

  const syndromeNotes = useMemo(() => {
    if (!muscle) return []
    return (Object.entries(muscle.syndromes) as [keyof typeof muscle.syndromes, string][]).map(
      ([id, role]) => `${getSyndrome(id).name}: typically ${role}`,
    )
  }, [muscle])

  const toggleCollapsed = () => setInspectorCollapsed(!inspectorCollapsed)

  const onHeaderPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!collapsible) return
    headerStartY.current = event.clientY
  }

  const onHeaderPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!collapsible || headerStartY.current == null) return
    const delta = event.clientY - headerStartY.current
    headerStartY.current = null
    if (!collapsed && delta > 36) setInspectorCollapsed(true)
    if (collapsed && delta < -36) setInspectorCollapsed(false)
  }

  const closeButton = (
    <button
      type="button"
      className="icon-btn"
      onClick={() => setSelectedId(null)}
      aria-label={muscle ? 'Close journal' : 'Close inspector'}
      data-testid="inspector-close"
    >
      ×
    </button>
  )

  const collapseControls = collapsible ? (
    <div className="inspector-sheet-actions">
      <button
        type="button"
        className="inspector-toggle-btn"
        onClick={toggleCollapsed}
        data-testid={collapsed ? 'inspector-expand' : 'inspector-minimise'}
      >
        {collapsed ? 'Details' : 'Minimise'}
      </button>
      {closeButton}
    </div>
  ) : (
    closeButton
  )

  if (collapsed && (muscle || structure)) {
    const name = muscle?.name ?? structure?.name ?? 'Selected structure'
    const region = muscle?.region ?? structure?.region ?? ''
    const status = record?.status
    return (
      <aside
        className={drawerClass}
        data-testid="journal-drawer"
        data-collapsed="true"
      >
        <SheetHandle collapsible={collapsible} collapsed={collapsed} onToggle={toggleCollapsed} />
        <div
          className="inspector-minibar"
          data-testid="inspector-minibar"
          onPointerDown={onHeaderPointerDown}
          onPointerUp={onHeaderPointerUp}
        >
          <button
            type="button"
            className="inspector-minibar-main"
            onClick={() => setInspectorCollapsed(false)}
            data-testid="inspector-minibar-expand"
          >
            {status && <i className={`status-dot ${status}`} title={STATUS_LABEL[status]} />}
            <span>
              <strong data-testid={muscle ? 'selected-muscle-name' : 'selected-structure-name'}>{name}</strong>
              <em>{region}</em>
            </span>
          </button>
          {collapseControls}
        </div>
      </aside>
    )
  }

  if (structure && !muscle) {
    return (
      <aside className={drawerClass} data-testid="journal-drawer" data-collapsed="false">
        <SheetHandle
          collapsible={collapsible || sheet}
          collapsed={false}
          onToggle={toggleCollapsed}
        />
        <div
          className="drawer-head"
          onPointerDown={onHeaderPointerDown}
          onPointerUp={onHeaderPointerUp}
        >
          <div>
            <p className="eyebrow">{SYSTEM_LABEL[structure.system]}</p>
            <h2 data-testid="selected-structure-name">{structure.name}</h2>
            <p className="latin">{structure.region}</p>
          </div>
          {collapseControls}
        </div>
        <section>
          <h3>Anatomical notes</h3>
          <dl className="facts">
            <div>
              <dt>System</dt>
              <dd data-testid="fact-system">{SYSTEM_LABEL[structure.system]}</dd>
            </div>
            <div>
              <dt>Layer</dt>
              <dd>{structure.layer}</dd>
            </div>
            <div>
              <dt>Key notes</dt>
              <dd data-testid="fact-notes">{structure.notes}</dd>
            </div>
          </dl>
        </section>
        <p className="muted">
          The NASM CES learning journal stays focused on muscles. Select a muscle to record status, confidence,
          and study notes.
        </p>
      </aside>
    )
  }

  if (!muscle || !record) {
    return (
      <aside className={`${drawerClass} empty`} data-testid="journal-drawer">
        <h2>Muscle reference & journal</h2>
        <p>
          Select a muscle on the 3D body or from the list to open its anatomical reference, National Academy
          of Sports Medicine (NASM) Corrective Exercise Specialist (CES) study card, and personal learning
          journal. Organs, nerves, bones, and vessels open an anatomy inspector with system notes.
        </p>
      </aside>
    )
  }

  return (
    <aside className={drawerClass} data-testid="journal-drawer" data-collapsed="false">
      <SheetHandle collapsible={collapsible || sheet} collapsed={false} onToggle={toggleCollapsed} />
      <div
        className="drawer-head"
        onPointerDown={onHeaderPointerDown}
        onPointerUp={onHeaderPointerUp}
      >
        <div>
          <p className="eyebrow">{muscle.region}</p>
          <h2 data-testid="selected-muscle-name">{muscle.name}</h2>
          <p className="latin">{muscle.latinName}</p>
        </div>
        {collapseControls}
      </div>

      <div className="status-row" data-testid="status-toggle">
        {STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            className={record.status === status ? `status-btn ${status} active` : `status-btn ${status}`}
            onClick={() => updateMuscle(muscle.id, { status })}
            data-testid={`status-${status}`}
          >
            {STATUS_LABEL[status]}
          </button>
        ))}
      </div>

      <div className="confidence">
        <span>Confidence</span>
        <div>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className={star <= record.confidence ? 'star on' : 'star'}
              onClick={() => updateMuscle(muscle.id, { confidence: star })}
              data-testid={`confidence-${star}`}
              aria-label={`${star} star confidence`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="flashcard-bar">
        <button
          type="button"
          className={flashcard ? 'active' : ''}
          onClick={() => {
            setFlashcard((value) => !value)
            setRevealed(false)
          }}
          data-testid="flashcard-toggle"
        >
          {flashcard ? 'Exit Test Yourself' : 'Test Yourself'}
        </button>
        {flashcard && (
          <button type="button" onClick={() => setRevealed((value) => !value)} data-testid="flashcard-reveal">
            {revealed ? 'Hide answers' : 'Reveal answers'}
          </button>
        )}
      </div>

      <section>
        <h3>Anatomical reference</h3>
        <dl className="facts">
          <div>
            <dt>Region</dt>
            <dd>{muscle.region}</dd>
          </div>
          <div>
            <dt>Layer</dt>
            <dd>{muscle.layer === 'deep' ? 'Deep' : 'Superficial'}</dd>
          </div>
          <div>
            <dt>Origin</dt>
            <dd data-testid="fact-origin">{hidden ? 'Hidden — recall, then reveal.' : muscle.origin}</dd>
          </div>
          <div>
            <dt>Insertion</dt>
            <dd data-testid="fact-insertion">{hidden ? 'Hidden — recall, then reveal.' : muscle.insertion}</dd>
          </div>
          <div>
            <dt>Concentric action</dt>
            <dd data-testid="fact-action">{hidden ? 'Hidden — recall, then reveal.' : muscle.concentricAction}</dd>
          </div>
          <div>
            <dt>Stabilization / movement role</dt>
            <dd>{hidden ? 'Hidden — recall, then reveal.' : muscle.stabilizationRole}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h3>NASM CES study card</h3>
        <p data-testid="ces-tendency">{hidden ? 'Hidden — recall the typical overactive or underactive tendency.' : muscle.cesTendency}</p>
        {syndromeNotes.length > 0 && !hidden && (
          <ul className="plain-list">
            {syndromeNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        <h4>Overhead Squat Assessment compensations</h4>
        {hidden ? (
          <p>Hidden — recall the linked compensations.</p>
        ) : (
          <ul className="plain-list">
            {muscle.ohsaCompensations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
        <h4>Corrective Exercise Continuum</h4>
        {hidden ? (
          <p>Hidden — recall Inhibit, Lengthen, Activate, and Integrate.</p>
        ) : (
          <ol className="continuum">
            <li>
              <strong>Inhibit / Self-Myofascial Release (SMR).</strong> {muscle.continuum.inhibit}
            </li>
            <li>
              <strong>Lengthen.</strong> {muscle.continuum.lengthen}
            </li>
            <li>
              <strong>Activate.</strong> {muscle.continuum.activate}
            </li>
            <li>
              <strong>Integrate.</strong> {muscle.continuum.integrate}
            </li>
          </ol>
        )}
      </section>

      <section>
        <h3>Personal study notes</h3>
        <textarea
          value={record.notes}
          onChange={(event) => updateMuscle(muscle.id, { notes: event.target.value })}
          placeholder="Write cues, mnemonics, or clinic observations…"
          data-testid="journal-notes"
        />
      </section>

      <section>
        <h3>Date-stamped journal</h3>
        <div className="entry-compose">
          <textarea
            value={entryText}
            onChange={(event) => setEntryText(event.target.value)}
            placeholder="Add a dated study entry"
            data-testid="journal-entry-input"
          />
          <button
            type="button"
            onClick={() => {
              addEntry(muscle.id, entryText)
              setEntryText('')
            }}
            data-testid="journal-entry-add"
          >
            Add entry
          </button>
        </div>
        <ul className="entry-list" data-testid="journal-entry-list">
          {record.entries.map((entry) => (
            <li key={entry.id}>
              <time>{new Date(entry.createdAt).toLocaleString()}</time>
              <p>{entry.text}</p>
              <button
                type="button"
                onClick={() => deleteEntry(muscle.id, entry.id)}
                data-testid={`journal-entry-delete-${entry.id}`}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  )
}
