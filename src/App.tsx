import { AnatomyCanvas } from './components/AnatomyCanvas'
import { HeaderBar } from './components/HeaderBar'
import { JournalDrawer } from './components/JournalDrawer'
import { LeftPanel } from './components/LeftPanel'
import { ViewportHud } from './components/ViewportHud'
import { AppProvider, useApp } from './context/AppContext'

function Workspace() {
  const { setPointer } = useApp()

  return (
    <div className="app-shell">
      <HeaderBar />
      <div className="workspace">
        <LeftPanel />
        <main
          className="viewport"
          onPointerMove={(event) => setPointer(event.clientX, event.clientY)}
        >
          <AnatomyCanvas />
          <ViewportHud />
        </main>
        <JournalDrawer />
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
