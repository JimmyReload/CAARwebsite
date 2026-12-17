import { Caption, Engraving, FolioTitle, FolioFoot } from './Folio'
import { Icon } from '../club/Marks'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import api from '../api'
import { t } from '../i18n'

/* PuzzleCat OAuth 失败码 → 文案 key（后端只回码，文案留在前端） */
const OAUTH_ERRORS = {
  invite: 'invites.first',
  state: 'auth.oauthState',
  denied: 'auth.oauthDenied',
  banned: 'auth.oauthBanned',
  noemail: 'auth.oauthNoEmail',
  unconfigured: 'auth.oauthUnconfigured',
  conflict: 'auth.oauthAccountConflict',
  invalidid: 'auth.oauthInvalidId',
}

/* App 与 AuthView 之间传错误码的键：App 处理完 ?oauth= 后写进来，AuthView 取一次即清 */
export const OAUTH_ERROR_KEY = 'caar:oauth-error:v1'
const destinations = new Map([
  ['/member', 'member'], ['/member/news', 'compose'], ['/hunts', 'hunts'], ['/account', 'account'],
])

export default function AuthView({ mode, onLogin }) {
  const isLogin = mode === 'login'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [inviteError, setInviteError] = useState('')
  const [invite, setInvite] = useState('')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [codeMsg, setCodeMsg] = useState('')
  const [codeOk, setCodeOk] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [sendingCode, setSendingCode] = useState(false)
  const [busy, setBusy] = useState(false)
  // null = 还没问出来（先不显示按钮，避免"点了才知道没配"）
  const [oauthReady, setOauthReady] = useState(null)
  const nav = useNavigate()
  const { state } = useLocation()
  const destination = destinations.has(state?.destination) ? state.destination : null

  /* OAuth 失败时 App 把错误码放进 sessionStorage 再跳到这里：取一次即清，
     刷新页面不会重复弹同一个错误 */
  useEffect(() => {
    let code = ''
    try {
      code = sessionStorage.getItem(OAUTH_ERROR_KEY) || ''
      if (code) sessionStorage.removeItem(OAUTH_ERROR_KEY)
    } catch { /* 隐私模式下忽略 */ }
    if (code) setMsg(t(OAUTH_ERRORS[code] || 'auth.oauthFailed'))
  }, [])

  /* 是否显示 PuzzleCat 登录入口 */
  useEffect(() => {
    api('/oauth/config')
      .then((d) => setOauthReady(!!d.puzzlecat))
      .catch(() => setOauthReady(false))
  }, [])

  const startOauth = async () => {
    if (!isLogin) {
      setInviteError('')
      if (!invite.trim()) { setInviteError(t('errors.inviteRequired')); return }
      setBusy(true)
      try {
        const result = await api('/oauth/puzzlecat/start?next=' + encodeURIComponent(destination || '/account'), {
          method: 'POST', body: { invite: invite.trim() }
        })
        window.location.assign(result.url)
      } catch (err) { setInviteError(err.message); setBusy(false) }
      return
    }
    // 整页跳转（不是 fetch）：授权页在别的域，必须让浏览器自己过去
    window.location.href = '/api/oauth/puzzlecat/start?next=' + encodeURIComponent(destination || '/account')
  }

  /* 验证码重发倒计时 */
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const sendCode = async () => {
    setCodeMsg(''); setCodeOk(false)
    const addr = email.trim()
    if (!addr) { setCodeMsg(t('errors.emailInvalid')); return }
    if (!invite.trim()) { setCodeMsg(t('errors.inviteRequired')); return }
    setSendingCode(true)
    try {
      await api('/email-code', { method: 'POST', body: { email: addr, purpose: 'register', invite: invite.trim() } })
      setCooldown(60)
      setCodeOk(true)
      setCodeMsg(t('auth.codeSent'))
    } catch (err) {
      setCodeMsg(err.message)
    } finally {
      setSendingCode(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setMsg('')
    try {
      const body = isLogin ? { username, password } : { username, password, nickname, email: email.trim(), code: code.trim(), invite: invite.trim() }
      const d = await api(isLogin ? '/login' : '/register', { method: 'POST', body })
      if (isLogin) {
        if (onLogin) onLogin(d.user)
        const staff = d.user && (d.user.role === 'admin' || d.user.role === 'superadmin')
        nav(destination || (staff ? '/admin' : '/member'), { replace:true })
      } else { setMsg(t('auth.registerOk')); setPassword(''); setCode(''); setInvite('') }
    } catch (err) { setMsg(err.message) } finally { setBusy(false) }
  }

  return (
    <main className="folio access">
      <div className="access-spread">
        <figure>
          <Engraving name={isLogin ? 'key' : 'book'} />
          <Caption name={isLogin ? 'key' : 'book'} />
        </figure>
        <div className="auth-card">
          <FolioTitle section={isLogin ? 'login' : 'register'} />
          <p className="auth-sub">{!isLogin ? t('auth.registerSub') : destination
            ? t('club.afterLogin', { page: t('folio.' + destinations.get(destination) + '.title') })
            : t('auth.loginSub')}</p>
          {!isLogin && <label className="invite-field">{t('invites.label')}
            <input form="account-form" value={invite} onChange={e => { setInvite(e.target.value); setInviteError('') }}
              autoComplete="off" spellCheck={false} placeholder={t('invites.placeholder')} required />
          </label>}
          {inviteError && <p role="alert" className="auth-msg">{inviteError}</p>}
          {oauthReady && (
            <>
              <button type="button" className="auth-oauth" disabled={busy} onClick={startOauth}>
                <span className="auth-oauth-mark" aria-hidden="true">PC</span>
                {t(isLogin ? 'auth.oauthTitle' : 'auth.oauthRegister')}
              </button>
              <p className="auth-note">{t(isLogin ? 'auth.oauthHint' : 'auth.oauthRegisterHint')}</p>
              <div className="auth-divider"><span>{t('auth.oauthDivider')}</span></div>
            </>
          )}
          <form id="account-form" onSubmit={submit} className={isLogin ? 'auth-form' : 'auth-form register-form'}>
            {!isLogin && (
              <label>{t('auth.nicknameLabel')}
                <input autoComplete="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder={t('auth.nicknamePlaceholder')} maxLength="20" />
              </label>
            )}
            <label>{t('auth.usernameLabel')}{!isLogin && t('auth.usernameLength')}
              <input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t(isLogin ? 'auth.loginName' : 'auth.usernamePlaceholder')} maxLength="20" required />
            </label>
            <label>{t('auth.passwordLabel')}
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={isLogin ? t('auth.passwordLabel') : t('auth.passwordPlaceholder')} minLength={isLogin ? 6 : 8} maxLength="200" autoComplete={isLogin ? 'current-password' : 'new-password'} required />
            </label>
            {!isLogin && (
              <>
                <label>{t('auth.emailLabel')}
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} autoComplete="email" maxLength="100" required />
                </label>
                <div className="field">
                  <label htmlFor="email-code">{t('auth.codeLabel')}</label>
                  <span className="code-row">
                    <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder={t('auth.codePlaceholder')} id="email-code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" required />
                    <button type="button" className="mini-btn" onClick={sendCode} disabled={sendingCode || cooldown > 0}>
                      {sendingCode ? t('auth.sendingCode') : cooldown > 0 ? t('auth.resendIn', { s: cooldown }) : t('auth.sendCode')}
                    </button>
                  </span>
                </div>
                {codeMsg && <p role={codeOk ? 'status' : 'alert'} className={"auth-msg " + (codeOk ? 'auth-msg--ok' : '')}>{codeMsg}</p>}
                <p className="auth-note">{t('auth.emailHint')}</p>
              </>
            )}
            {msg && <p role={msg === t('auth.registerOk') ? 'status' : 'alert'} className={"auth-msg " + (msg === t('auth.registerOk') ? 'auth-msg--ok' : '')}>{msg}</p>}
            <button className="auth-btn" disabled={busy}>{busy ? t('auth.busy') : (isLogin ? t('auth.login') : t('auth.register'))}
              {!busy && <Icon name="arrow" size={18}/>}
            </button>
          </form>
          <p className="auth-alt">
            {isLogin ? (
              <span>{t('auth.noAccount')}<Link to="/register" state={{ destination }}>{t('auth.goRegister')}</Link></span>
            ) : (
              <span>{t('auth.hasAccount')}<Link to="/login" state={{ destination }}>{t('auth.goLogin')}</Link></span>
            )}
            <Link to="/#contact">{t('folio.join')} ↗</Link>
          </p>
          {isLogin && oauthReady && <p className="auth-note auth-note--foot">{t('auth.oauthNoAccountNote')}</p>}
        </div>
      </div>
      <FolioFoot />
    </main>
  )
}
