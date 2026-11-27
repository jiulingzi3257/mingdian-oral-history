import { useEffect, useState } from 'react'
import { api } from '../api'

export default function ExportPage({ personId }) {
  const [preview, setPreview] = useState('')
  const [bio, setBio] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.preview(personId)
      .then((res) => { setPreview(res.markdown); setBio(res.bio) })
      .catch((e) => setError(e.message))
  }, [personId])

  return (
    <div>
      <h1>传记导出</h1>
      <p className="muted">三种产出：网页时间轴（见时间轴页）、Word 传记文稿、结构化档案表 CSV。</p>

      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

      {bio && (
        <div className="card">
          <div className="muted">
            共 {bio.meta.eventCount} 条事件，其中重点叙事 {bio.meta.repeatedCount} 条；
            存疑 {bio.uncertain.length} 条，拒绝谈及 {bio.refused.length} 条。
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
            <a href={api.biographyDocxUrl(personId)}><button className="primary">下载 Word 传记</button></a>
            <a href={api.archiveCsvUrl(personId)}><button>下载档案表 CSV</button></a>
          </div>
        </div>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>文稿预览</h2>
        <pre>{preview || '（暂无内容）'}</pre>
      </div>
    </div>
  )
}
