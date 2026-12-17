import { useEffect, useState } from 'react'
import { t } from '../i18n'
import api from '../api'
import { fmtDateTime } from '../time'
import './invites.css'

export default function AdminInvites() {
  const [list, setList] = useState([])
  const [fresh, setFresh] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    api('/admin/invites').then(data => { if (active) setList(data.list) })
      .catch(e => { if (active) setError(e.message) })
      .finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [])

  async function update(method, id) {
    if (busy || (id && !window.confirm(t('invites.confirm', {id})))) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (method !== 'GET') {
        const result = await api('/admin/invites' + (id ? '/' + id : ''), {method, body:{}})
        if (method === 'POST') setFresh(result)
        else if (fresh?.id === id) setFresh(null)
      }
      const data = await api('/admin/invites')
      setList(data.list)
      setFresh(old => old && data.list.some(item => item.id === old.id) ? old : null)
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(fresh.code)
      setNotice(t('invites.copied'))
    } catch { setNotice(t('invites.manual')) }
  }

  return <section className="invite-panel">
    <div className="btn-row">
      <button className="auth-btn" disabled={busy} onClick={() => update('POST')}>{t('invites.create')}</button>
      <button className="mini-btn" disabled={busy} onClick={() => update('GET')}>{t('invites.refresh')}</button>
    </div>
    {error && <p role="alert" className="auth-msg">{error}</p>}
    {fresh && <div className="invite-result">
      <p>#{fresh.id}　{t('invites.save')}</p>
      <div className="btn-row"><code>{fresh.code}</code>
        <button className="mini-btn" onClick={copy}>{t('invites.copy')}</button>
        <span role="status">{notice}</span>
      </div>
    </div>}
    <h2 className="panel-sec-title">{t('invites.active')} · {list.length}</h2>
    {!busy && !error && !list.length && <p className="panel-empty">{t('invites.empty')}</p>}
    {list.map(item => <div className="admin-row" key={item.id}>
      <code>#{item.id}　••••{item.suffix}</code>
      <time>{fmtDateTime(item.created_at)}</time>
      <button className="mini-btn mini-btn--danger" disabled={busy} onClick={() => update('DELETE', item.id)}>{t('invites.remove')}</button>
    </div>)}
  </section>
}
