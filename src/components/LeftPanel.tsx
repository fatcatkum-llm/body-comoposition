import { LAYER_CONTROLS, SYSTEM_LABEL } from '../data/anatomy'
import { SYNDROMES } from '../data/syndromes'
import { REGIONS, type AnatomySystem, type LayerId } from '../types'
import { useApp, useFilteredMuscles, useFilteredStructures } from '../context/AppContext'
import { getMuscleJournal } from '../lib/storage'
import { STATUS_LABEL } from '../lib/colors'

const SYSTEMS: { id: AnatomySystem | 'all'; label: string }[] = [
  { id: 'all', label: 'All systems' },
  { id: 'muscle', label: 'Muscles' },
  { id: 'skin', label: 'Skin' },
  { id: 'connective', label: 'Connective tissue' },
  { id: 'skeleton', label: 'Bones' },
  { id: 'organs', label: 'Organs' },
  { id: 'cardiovascular', label: 'Vessels' },
  { id: 'nervous', label: 'Nerves' },
]

export function LeftPanel({ mode = 'full' }: { mode?: 'full' | 'layers' | 'muscles' }) {
  const {
    layers,
    setLayerOpacity,
    toggleLayer,
    revealInternals,
    search,
    setSearch,
    regionFilter,
    setRegionFilter,
    statusFilter,
    setStatusFilter,
    syndromeFilter,
    setSyndromeFilter,
    catalogFocus,
    setCatalogFocus,
    systemFilter,
    setSystemFilter,
    selectedId,
    setSelectedId,
    setInspectorCollapsed,
    journal,
  } = useApp()

  const selectFromCatalog = (id: string) => {
    setSelectedId(id)
    setInspectorCollapsed(true)
  }
  const muscles = useFilteredMuscles()
  const structures = useFilteredStructures()

  const showLayers = mode !== 'muscles'
  const showMuscles = mode !== 'layers'

  return (
    <aside className={mode === 'full' ? 'left-panel' : 'left-panel embedded'}>
      {showLayers && (
      <section>
        {mode === 'full' && <h2>Anatomical layers</h2>}
        <div className="layer-list">
          {LAYER_CONTROLS.map((layer) => (
            <label key={layer.id} className="layer-row">
              <span className="layer-head">
                <input
                  type="checkbox"
                  checked={layers.visible[layer.id]}
                  onChange={() => toggleLayer(layer.id as LayerId)}
                  data-testid={`layer-toggle-${layer.id}`}
                />
                {layer.label}
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={layers.opacity[layer.id]}
                onChange={(event) => setLayerOpacity(layer.id, Number(event.target.value))}
                data-testid={`layer-slider-${layer.id}`}
              />
            </label>
          ))}
        </div>
        <button type="button" className="peel-btn" onClick={revealInternals} data-testid="reveal-internals">
          Peel skin & muscles
        </button>
      </section>
      )}

      {showMuscles && (
      <>
      <section>
        <h2>Search & filter</h2>
        <div className="catalog-tabs" data-testid="catalog-focus">
          <button
            type="button"
            className={catalogFocus === 'ces' ? 'active' : ''}
            onClick={() => setCatalogFocus('ces')}
            data-testid="focus-ces"
          >
            NASM CES Muscles
          </button>
          <button
            type="button"
            className={catalogFocus === 'all' ? 'active' : ''}
            onClick={() => setCatalogFocus('all')}
            data-testid="focus-all"
          >
            All Anatomy Systems
          </button>
        </div>
        <input
          className="search-input"
          type="search"
          placeholder={catalogFocus === 'ces' ? 'Search muscles' : 'Search all anatomy'}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          data-testid="search-input"
        />
        {catalogFocus === 'ces' ? (
          <div className="filter-grid">
            <select
              value={regionFilter}
              onChange={(event) => setRegionFilter(event.target.value)}
              data-testid="filter-region"
            >
              <option value="all">All regions</option>
              {REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              data-testid="filter-status"
            >
              <option value="all">All statuses</option>
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="learned">Learned</option>
            </select>
            <select
              value={syndromeFilter}
              onChange={(event) => setSyndromeFilter(event.target.value)}
              data-testid="filter-syndrome"
            >
              <option value="all">All NASM CES syndromes</option>
              {SYNDROMES.map((syndrome) => (
                <option key={syndrome.id} value={syndrome.id}>
                  {syndrome.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="filter-grid">
            <select
              value={systemFilter}
              onChange={(event) => setSystemFilter(event.target.value)}
              data-testid="filter-system"
            >
              {SYSTEMS.map((system) => (
                <option key={system.id} value={system.id}>
                  {system.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      <section className="muscle-list-section">
        {catalogFocus === 'ces' ? (
          <>
            <h2>
              Muscles <span>{muscles.length}</span>
            </h2>
            <ul className="muscle-list" data-testid="muscle-list">
              {muscles.map((muscle) => {
                const status = getMuscleJournal(journal, muscle.id).status
                return (
                  <li key={muscle.id}>
                    <button
                      type="button"
                      className={selectedId === muscle.id ? 'muscle-item active' : 'muscle-item'}
                      onClick={() => selectFromCatalog(muscle.id)}
                      data-testid={`muscle-item-${muscle.id}`}
                    >
                      <span>
                        <strong>{muscle.name}</strong>
                        <em>{muscle.region}</em>
                      </span>
                      <i className={`status-dot ${status}`} title={STATUS_LABEL[status]} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        ) : (
          <>
            <h2>
              Structures <span>{structures.length}</span>
            </h2>
            <ul className="muscle-list" data-testid="structure-list">
              {structures.map((structure) => (
                <li key={structure.id}>
                  <button
                    type="button"
                    className={selectedId === structure.id ? 'muscle-item active' : 'muscle-item'}
                    onClick={() => selectFromCatalog(structure.id)}
                    data-testid={`structure-item-${structure.id}`}
                  >
                    <span>
                      <strong>{structure.name}</strong>
                      <em>{SYSTEM_LABEL[structure.system]}</em>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      </>
      )}
    </aside>
  )
}
