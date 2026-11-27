import { useEffect, useState } from 'react'
import { api, store } from './api'
import ErrorBoundary from './components/ErrorBoundary'
import SetupPage from './pages/SetupPage'
import ConsentPage from './pages/ConsentPage'
import ChatPage from './pages/ChatPage'
import TimelinePage from './pages/TimelinePage'
import ArchivePage from './pages/ArchivePage'
import ExportPage from './pages/ExportPage'

const NAV = [
  { key: 'chat', label: '访谈' },
  { key: 'timeline', label: '时间轴' },
  { key: 'archive', label: '档案表' },
  { key: 'export', label: '传记导出' },
  { key: 'setup', label: '建档' }
]

export default function App() {
  const [personId, setPersonId] = useState(store.getPersonId())
  const [person, setPerson] = useState(null)
  const [page, setPage] = useState('chat')

  const consented = !!(person && person.consent && person.consent.agreedAt)

  useEffect(() => {
    if (!personId) return
    api.getPerson(personId).then(setPerson).catch(() => {
      store.clear()
      setPersonId(null)
      setPerson(null)
    })
  }, [personId])

  const handlePersonCreated = (id) => {
    store.setPersonId(id)
    setPersonId(id)
    api.getPerson(id).then((p) => { setPerson(p); setPage('chat') })
  }

  if (!personId) {
    return <SetupPage onCreated={handlePersonCreated} />
  }

  // 未签知情同意：强制先走同意书，不进入访谈与产出页
  if (!consented) {
    return <ConsentPage person={person} onDone={() => api.getPerson(personId).then(setPerson)} />
  }

  return (
    <>
      <header style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <h1 style={{ margin: '16px 0' }}>明典人生</h1>
        {person && <span className="muted">受访人：{person.displayName}</span>}
      </header>
      <nav style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {NAV.map((n) => (
          <button
            key={n.key}
            className={page === n.key ? 'primary' : ''}
            onClick={() => setPage(n.key)}
          >
            {n.label}
          </button>
        ))}
      </nav>

      <ErrorBoundary>
        {page === 'setup' && <SetupPage onCreated={handlePersonCreated} person={person} />}
        {page === 'chat' && <ChatPage personId={personId} />}
        {page === 'timeline' && <TimelinePage personId={personId} />}
        {page === 'archive' && <ArchivePage personId={personId} />}
        {page === 'export' && <ExportPage personId={personId} />}
      </ErrorBoundary>
    </>
  )
}
