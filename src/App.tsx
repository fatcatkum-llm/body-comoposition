import { useEffect, useState } from 'react'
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
  const { selectedId, setPointer } = useApp()
  const layout = useViewportLayout()
  const [phoneSheet, setPhoneSheet] = useState<PhoneSheet>(null)
  const isPhone = layout.tier === 'phone'
  const isTablet = layout.tier === 'tablet'
  const showInspector = layout.tier === 'desktop' || Boolean(selectedId)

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
          <JournalDrawer overlay={isTablet || isPhone} sheet={isPhone} />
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
