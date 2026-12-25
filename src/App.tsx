import { useEffect, useMemo, useState } from 'react'
import { AnatomyCanvas } from './components/AnatomyCanvas'
import { HeaderBar } from './components/HeaderBar'
import { JournalDrawer } from './components/JournalDrawer'
import { LeftPanel } from './components/LeftPanel'
import { PhoneDock } from './components/PhoneDock'
import { ViewportHud } from './components/ViewportHud'
import { AppProvider, useApp } from './context/AppContext'
import { useViewportLayout } from './hooks/useViewportLayout'

type PhoneSheet = 'layers' | 'muscles' | 'views' | null

function Workspace() {
  const { selectedId, setPointer, inspectorCollapsed, setInspectorOcclusion } = useApp()
  const layout = useViewportLayout()
  const [phoneSheet, setPhoneSheet] = useState<PhoneSheet>(null)
  const isPhone = layout.tier === 'phone'
  const isTablet = layout.tier === 'tablet'
  const collapsibleInspector = isPhone || isTablet
  const showInspector = layout.tier === 'desktop' || Boolean(selectedId)

  const inspectorOcclusion = useMemo(() => {
    if (!selectedId || !collapsibleInspector) return { bottom: 0, right: 0 }
    const compactBar = Math.min(0.12, 76 / Math.max(layout.height, 1))
    if (inspectorCollapsed) return { bottom: compactBar, right: 0 }
    if (isPhone) return { bottom: 0.52, right: 0 }
    const overlayWidth = Math.min(360, layout.width * 0.92)
    return { bottom: 0, right: overlayWidth / Math.max(layout.width, 1) }
  }, [
    collapsibleInspector,
    inspectorCollapsed,
    isPhone,
    layout.height,
    layout.width,
    selectedId,
  ])

  useEffect(() => {
    setInspectorOcclusion(inspectorOcclusion)
  }, [inspectorOcclusion, setInspectorOcclusion])

  useEffect(() => {
    if (!isPhone) setPhoneSheet(null)
  }, [isPhone])

  useEffect(() => {
    if (selectedId) setPhoneSheet(null)
  }, [selectedId])

  return (
    <div
      className="app-shell"
      data-device-tier={layout.tier}
      data-orientation={layout.orientation}
      data-pointer={layout.coarsePointer ? 'coarse' : 'fine'}
      data-inspector={selectedId ? (inspectorCollapsed ? 'collapsed' : 'expanded') : 'closed'}
      style={{
        ['--app-vh' as string]: `${layout.height}px`,
        ['--viewport-w' as string]: `${layout.width}px`,
        ['--viewport-h' as string]: `${layout.height}px`,
        ['--viewport-aspect' as string]: layout.aspect.toFixed(4),
      }}
    >
      <HeaderBar compact={isPhone} />
      <div className="workspace">
        {!isPhone && <LeftPanel />}
        <main
          className="viewport"
          onPointerMove={(event) => setPointer(event.clientX, event.clientY)}
        >
          <AnatomyCanvas />
          <ViewportHud compact={isPhone} hidePresets={isPhone} />
          {isPhone && !selectedId && (
            <PhoneDock
              sheet={phoneSheet}
              onToggle={(next) => setPhoneSheet((current) => (current === next ? null : next))}
              onClose={() => setPhoneSheet(null)}
            />
          )}
        </main>
        {showInspector && (
          <JournalDrawer
            overlay={isTablet || isPhone}
            sheet={isPhone}
            collapsible={collapsibleInspector}
          />
        )}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Workspace />
    </AppProvider>
  )
}
