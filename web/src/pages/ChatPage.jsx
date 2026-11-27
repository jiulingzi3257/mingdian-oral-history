import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { ACTION_LABEL, EVIDENCE_LABEL, EVIDENCE_TAG_CLASS } from '../constants'

export default function ChatPage({ personId }) {
  const [sessionId, setSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [leads, setLeads] = useState([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [recording, setRecording] = useState(false)
  const bottomRef = useRef(null)

  const startSession = async () => {
    const session = await api.createSession({ personId })
    setSessionId(session.id)
    setMessages(session.messages || [])
  }

  useEffect(() => {
    startSession().catch((e) => {
      setNotice(e.message)
      // 同意失效/未签：回到门禁页由 App 拦截
      if (e.code === 'CONSENT_REQUIRED') setTimeout(() => window.location.reload(), 1200)
    })
    api.leads(personId).then(setLeads).catch(() => {})
  }, [personId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    const text = input.trim()
    if (!text || busy || !sessionId) return
    setBusy(true)
    setNotice('')
    setMessages((m) => [...m, { role: 'elder', text, at: new Date().toISOString() }])
    setInput('')
    try {
      const res = await api.chat(sessionId, text)
      setMessages((m) => [
        ...m,
        { role: 'ai', text: res.reply, at: new Date().toISOString(), meta: { action: res.action, evidence: res.event?.evidence } }
      ])
      setLeads(res.leads)
    } catch (e) {
      if (e.code === 'CONSENT_REQUIRED') {
        setNotice('需要先完成知情同意，正在返回同意书…')
        setTimeout(() => window.location.reload(), 1200)
        return
      }
      setNotice(e.message)
      setMessages((m) => [...m, { role: 'ai', text: '（服务暂不可用，请稍后再试。）', at: new Date().toISOString() }])
    } finally {
      setBusy(false)
    }
  }

  const mockVoice = () => {
    setRecording(true)
    setNotice('语音录入为占位接口：真实方言识别接入后，可直接说话转文字。')
    setTimeout(() => setRecording(false), 1500)
  }

  const openLeads = leads.filter((l) => l.status === 'open')

  return (
    <div className="chat-layout" style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 16 }}>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: '60vh' }}>
        <div className="muted">对话区：一轮只聊一件事，您慢慢说，我在听。</div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.role === 'elder' ? 'flex-end' : 'flex-start', margin: '14px 0' }}>
              <div className={`bubble ${m.role === 'elder' ? 'elder' : 'ai'}`}>
                {m.text}
                {m.meta?.action && (
                  <div style={{ marginTop: 8 }}>
                    <span className="tag">{ACTION_LABEL[m.meta.action] || m.meta.action}</span>
                    {m.meta.evidence && (
                      <span className={`tag ${EVIDENCE_TAG_CLASS[m.meta.evidence]}`}>
                        {EVIDENCE_LABEL[m.meta.evidence]}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {notice && <div className="muted" style={{ color: 'var(--amber)' }}>{notice}</div>}

        <div style={{ display: 'flex', gap: 12, marginTop: 14, alignItems: 'center' }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="说一段往事，或先从吃什么聊起…"
            disabled={busy}
          />
          <button className="voice-btn" onClick={mockVoice} title="语音录入（占位）" aria-label="语音录入">
            {recording ? '●' : '🎤'}
          </button>
          <button className="primary" onClick={send} disabled={busy || !input.trim()} style={{ minWidth: 96 }}>
            {busy ? '…' : '发送'}
          </button>
        </div>
      </div>

      <aside>
        <details className="card" open={false}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>线索队列（{openLeads.length}）</summary>
          <div style={{ marginTop: 12 }}>
            {openLeads.length === 0 && <div className="muted">暂无待办线索</div>}
            {openLeads.map((l) => (
              <div key={l.id} style={{ margin: '10px 0', borderBottom: '1px dashed var(--line)', paddingBottom: 10 }}>
                <span className={`tag ${l.type === 'refused' ? 'red' : l.type === 'echo' ? 'amber' : l.type === 'alert' ? 'red' : ''}`}>
                  {l.type === 'refused' ? '拒绝留档' : l.type === 'echo' ? '待回声' : l.type === 'alert' ? '安全提醒' : '待追问'}
                </span>
                <div className="muted">{l.text}</div>
              </div>
            ))}
          </div>
        </details>
        <button onClick={startSession}>另开一段访谈</button>
      </aside>
    </div>
  )
}
