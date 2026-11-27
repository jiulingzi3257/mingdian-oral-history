import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { EVIDENCE_LABEL, EVIDENCE_TAG_CLASS, STAGE_LABEL } from '../constants'

const STATUS_LABEL = {
  active: '已记录',
  'pending-verification': '待复核',
  uncertain: '存疑',
  refused: '拒绝',
  closed: '已关闭'
}

export default function ArchivePage({ personId }) {
  const [events, setEvents] = useState([])
  const [evidence, setEvidence] = useState('')
  const [stage, setStage] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = () => api.events(personId, { evidence, stage }).then(setEvents).catch(() => {})

  useEffect(load, [personId, evidence, stage])

  const filtered = useMemo(() => events, [events])

  const confirmEvent = async (id) => {
    setBusyId(id)
    try {
      await api.updateEvent(id, { evidence: 'verified' })
      await load()
    } catch (e) {
      alert(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <h1>档案表</h1>
      <p className="muted">事件条目、证据等级与出处留痕；存疑条目可由家属/经办人人工复核确认，规则层不自动转正。导出见「传记导出」页。</p>

      <div className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <label style={{ width: 200 }}>
          证据等级
          <select value={evidence} onChange={(e) => setEvidence(e.target.value)}>
            <option value="">全部</option>
            {Object.entries(EVIDENCE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label style={{ width: 200 }}>
          人生阶段
          <select value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="">全部</option>
            {Object.entries(STAGE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left' }}>
              <th>阶段</th><th>年代</th><th>地点</th><th>人物</th><th>事件描述</th>
              <th>证据</th><th>次数</th><th>状态</th><th>复核</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr key={e.id} style={{ borderTop: '1px solid var(--line)' }}>
                <td>{STAGE_LABEL[e.stage] || '—'}</td>
                <td>{(e.timeAnchor && e.timeAnchor.decade) || '待考'}</td>
                <td>{e.place || '—'}</td>
                <td>{(e.people || []).join('、') || '—'}</td>
                <td>
                  {e.description}
                  {(e.versions || []).length > 1 && (
                    <div className="muted" style={{ marginTop: 4 }}>
                      另有 {(e.versions || []).length - 1} 版原话并列留存
                    </div>
                  )}
                </td>
                <td><span className={`tag ${EVIDENCE_TAG_CLASS[e.evidence]}`}>{EVIDENCE_LABEL[e.evidence]}</span></td>
                <td>{e.mentionCount}</td>
                <td>{STATUS_LABEL[e.status] || e.status}</td>
                <td>
                  {e.evidence === 'uncertain' && (
                    <button
                      className="primary"
                      style={{ minHeight: 40, fontSize: 16, padding: '8px 14px' }}
                      disabled={busyId === e.id}
                      onClick={() => confirmEvent(e.id)}
                    >
                      {busyId === e.id ? '…' : '确认属实'}
                    </button>
                  )}
                  {e.evidence === 'verified' && (
                    <span className="muted">已复核{e.reviewedAt ? ` · ${new Date(e.reviewedAt).toLocaleDateString('zh-CN')}` : ''}</span>
                  )}
                  {e.evidence === 'refused' && <span className="muted">不复核</span>}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={9} className="muted">暂无条目</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
