import { useEffect, useState } from 'react'
import { api } from '../api'

export default function SetupPage({ onCreated, person }) {
  const [dialects, setDialects] = useState([])
  const [form, setForm] = useState({
    displayName: person?.displayName || '',
    birthYear: person?.birthYear || '',
    birthDecade: person?.birthDecade || '',
    dialects: person?.dialects || ['mandarin'],
    mode: person?.mode || 'companion',
    signature: person?.signature || 'real',
    aliasName: person?.aliasName || '',
    notes: person?.notes || ''
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.dialects().then(setDialects).catch(() => setDialects([]))
  }, [])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const toggleDialect = (code) => {
    setForm((f) => ({
      ...f,
      dialects: f.dialects.includes(code)
        ? f.dialects.filter((d) => d !== code)
        : [...f.dialects, code]
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.displayName.trim()) {
      setError('请先填写对长辈的称呼（如阿伯、阿婆）。')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        birthYear: form.birthYear || null,
        birthDecade: form.birthDecade || null,
        aliasName: form.signature === 'alias' ? form.aliasName : null
      }
      if (person) {
        await api.updatePerson(person.id, payload)
        onCreated(person.id)
      } else {
        const created = await api.createPerson(payload)
        onCreated(created.id)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h1>建档</h1>
      <p className="muted">先记下长辈的基本情况；方言口吻与使用模式可后续再改。带 * 为必填。</p>

      <form className="card" onSubmit={submit}>
        <label>
          称呼 *
          <input
            value={form.displayName}
            onChange={(e) => set('displayName', e.target.value)}
            placeholder="如：林伯、陈阿婆"
          />
        </label>

        <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
          <label>
            生年（可选）
            <input
              value={form.birthYear}
              onChange={(e) => set('birthYear', e.target.value)}
              placeholder="如 1948"
            />
          </label>
          <label>
            出生年代（可选）
            <input
              value={form.birthDecade}
              onChange={(e) => set('birthDecade', e.target.value)}
              placeholder="如 1940"
            />
          </label>
        </div>

        <div style={{ marginTop: 12 }}>
          <div className="muted">方言片区（可多选；当前仅 AI 口吻层面，方言转写接口预留）</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
            {dialects.map((d) => (
              <label key={d.code} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="checkbox"
                  style={{ width: 'auto' }}
                  checked={form.dialects.includes(d.code)}
                  onChange={() => toggleDialect(d.code)}
                />
                {d.label}
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
          <label>
            使用模式
            <select value={form.mode} onChange={(e) => set('mode', e.target.value)}>
              <option value="companion">家属陪同</option>
              <option value="self">老人自用</option>
            </select>
          </label>
          <label>
            传记署名
            <select value={form.signature} onChange={(e) => set('signature', e.target.value)}>
              <option value="real">实名</option>
              <option value="alias">化名</option>
            </select>
          </label>
        </div>

        {form.signature === 'alias' && (
          <label style={{ marginTop: 12, display: 'block' }}>
            化名
            <input
              value={form.aliasName}
              onChange={(e) => set('aliasName', e.target.value)}
              placeholder="传记中使用的称呼"
            />
          </label>
        )}

        <label style={{ marginTop: 12, display: 'block' }}>
          备注（可选）
          <textarea
            rows={3}
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="如身体状况、忌讳话题、家庭关系等，供访谈时参考"
          />
        </label>

        {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

        <div style={{ marginTop: 16 }}>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? '保存中…' : person ? '保存并继续' : '开始访谈'}
          </button>
        </div>
      </form>
    </div>
  )
}
