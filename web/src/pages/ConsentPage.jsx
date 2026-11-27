import { useEffect, useState } from 'react'
import { api } from '../api'

export default function ConsentPage({ person, onDone }) {
  const [tpl, setTpl] = useState(null)
  const [agreed, setAgreed] = useState([])
  const [scope, setScope] = useState({ familyArchive: true, publicRelease: false })
  const [sign, setSign] = useState({ elderName: person?.displayName || '', relation: '', witness: '' })
  const [errors, setErrors] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.consentTemplate().then(setTpl).catch((e) => setErrors([e.message]))
  }, [])

  // person 异步到达后，回填称呼（用户未手填时）
  useEffect(() => {
    if (person?.displayName) {
      setSign((s) => (s.elderName ? s : { ...s, elderName: person.displayName }))
    }
  }, [person])

  if (!tpl) return <div className="card muted">正在加载同意书…</div>

  const toggleSection = (key) => {
    setAgreed((a) => (a.includes(key) ? a.filter((k) => k !== key) : [...a, key]))
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors([])
    try {
      await api.submitConsent(person.id, { agreedSections: agreed, scope, sign })
      onDone(person.id)
    } catch (err) {
      const body = await err.response?.json?.().catch(() => ({}))
      setErrors(body.errors || [err.message])
    } finally {
      setSaving(false)
    }
  }

  const allAgreed = tpl.sections.every((s) => agreed.includes(s.key))

  return (
    <div>
      <h1>{tpl.title}</h1>
      <p className="muted">{tpl.plainLanguageNote}</p>

      <form onSubmit={submit}>
        <h2>一、请逐条听明白再勾选</h2>
        {tpl.sections.map((sec) => (
          <label key={sec.key} className="card" style={{ display: 'block', cursor: 'pointer' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <input
                type="checkbox"
                style={{ width: 24, height: 24, marginTop: 4, flex: 'none' }}
                checked={agreed.includes(sec.key)}
                onChange={() => toggleSection(sec.key)}
              />
              <div>
                <div style={{ fontWeight: 600 }}>{sec.title}</div>
                <div className="muted" style={{ marginTop: 4 }}>{sec.body}</div>
              </div>
            </div>
          </label>
        ))}

        <h2>二、记录用来做什么（可勾选）</h2>
        {tpl.scopeChoices.map((c) => (
          <label key={c.key} className="card" style={{ display: 'block', cursor: 'pointer' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <input
                type="checkbox"
                style={{ width: 24, height: 24, marginTop: 4, flex: 'none' }}
                checked={scope[c.key]}
                onChange={() => setScope((s) => ({ ...s, [c.key]: !s[c.key] }))}
              />
              <div>
                <div style={{ fontWeight: 600 }}>{c.title}</div>
                <div className="muted" style={{ marginTop: 4 }}>{c.body}</div>
              </div>
            </div>
          </label>
        ))}

        <h2>三、签署</h2>
        <div className="card" style={{ display: 'grid', gap: 12 }}>
          <label>
            {tpl.signBlock.elderNameLabel}
            <input value={sign.elderName} onChange={(e) => setSign((s) => ({ ...s, elderName: e.target.value }))} />
          </label>
          <label>
            {tpl.signBlock.relationLabel}
            <input value={sign.relation} onChange={(e) => setSign((s) => ({ ...s, relation: e.target.value }))} placeholder="如：儿子、女儿、孙女" />
          </label>
          <label>
            {tpl.signBlock.witnessLabel}
            <input value={sign.witness} onChange={(e) => setSign((s) => ({ ...s, witness: e.target.value }))} />
          </label>
          <div className="muted">{tpl.signBlock.note}</div>
        </div>

        {errors.length > 0 && (
          <div className="card" style={{ color: 'var(--red)' }}>
            {errors.map((er, i) => <div key={i}>· {er}</div>)}
          </div>
        )}

        <button type="submit" className="primary" disabled={saving || !allAgreed} style={{ marginTop: 16, fontSize: 18, padding: '14px 28px' }}>
          {saving ? '提交中…' : '我已听明白，同意开始记录'}
        </button>
      </form>
    </div>
  )
}
