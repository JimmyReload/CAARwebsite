import { useCallback, useEffect, useRef, useState } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Home as ClubHome, ClubHeader } from './club/Club'
import AuthView, { OAUTH_ERROR_KEY } from './views/AuthView'
import MemberView from './views/MemberView'
import AdminView from './views/AdminView'
import HuntsView from './views/HuntsView'
import AccountView from './views/AccountView'
import NewsView from './views/NewsView'
import MemberNewsView from './views/MemberNewsView'
import { t } from './i18n'
import api from './api'
import { prefetchHunts, clearHuntsCache, syncHuntsAuth, adoptHuntsIdentity } from './huntsCache'
import {
  prefetchPanel, clearPanelCache, readUserCache, writeUserCache,
  syncPanelAuth, adoptPanelIdentity, markPanelAuthUnverified
} from './panelCache'

/* 角色：admin 与 superadmin 都算职员 */
const isStaff = (u) => !!u && (u.role === 'admin' || u.role === 'superadmin')

/* 认证代次守卫（auth epoch）
   · 每次身份落定（登录、退出、/me 确认）都会 bump：任何更早发出的 /me 随即过期。
   · refresh 发起时 bump() 取号，回调里用 commit(snap, fn) 提交：
     代次变了就整份忽略 —— mount 时发出的 /me 不会在用户随后登录后才返回、
     把新登录的身份覆盖回旧值；两个并发 /me 也只有最后发起的那一个能落地。
   · 导出仅用于回归测试；页面里由 useUser 的 ref 持有。 */
export function createAuthGate() {
  let seq = 0
  return {
    snapshot: () => seq,
    bump: () => { seq += 1; return seq },
    commit: (snap, fn) => (snap === seq ? fn() : null)
  }
}

/* 复用同一条身份确认路径做显式 refresh 与 visibilitychange：刷新期间沿用当前身份渲染，
   只有 /me 成功后才采纳新身份并同步未读数。 */
export function createAuthRefresher({ authGate, request, adopt, invalidate = () => {}, markUnverified, setVerified, setNotifUnread, setAuthError }) {
  return () => {
    const snap = authGate.bump()
    // Shared cookies can change outside this tab. Revoke old private-cache flights
    // before /me settles, including when identity verification later fails.
    invalidate()
    markUnverified()
    setVerified(false)
    setAuthError('')
    return request()
      .then((d) => authGate.commit(snap, () => {
        adopt(d.user || null, true)
        setNotifUnread(d.notifUnread || 0)
        setAuthError('')
        return d.user || null
      }))
      .catch((err) => authGate.commit(snap, () => {
        markUnverified()
        setVerified(false)
        setAuthError((err && err.message) || t('api.failed'))
        return null
      }))
  }
}

/* 返回清理函数，便于验证并确保监听器调用完整的身份 refresh，而不只是取未读数。 */
export function bindVisibilityRefresh(documentRef, refresh) {
  const onVisible = () => {
    if (documentRef.visibilityState === 'visible') return refresh()
  }
  documentRef.addEventListener('visibilitychange', onVisible)
  return () => documentRef.removeEventListener('visibilitychange', onVisible)
}

/* 用户态
   · 先用上次的登录态快照渲染外壳，/me 成功后再校正身份与未读数。
   · /me 网络失败或服务端错误：不再整页拦截，继续按本地快照渲染，后台退避重试；
     只有正常的 200 {user:null} 才算「未登录」，此时清掉缓存身份与数据。
   · 身份一变就同步给缓存层（syncPanelAuth/syncHuntsAuth），旧在途请求随之作废。 */
function useUser() {
  // 快照只用来占位；顺手登记「这些缓存属于谁」，但不作废它（刚打开页面，缓存本就是这人的）
  const [initial] = useState(() => {
    const u = readUserCache()
    if (u && u.id) {
      adoptPanelIdentity(u.id)
      adoptHuntsIdentity(u.id)
    }
    return u
  })
  const [user, setUserState] = useState(() => initial)
  const [notifUnread, setNotifUnread] = useState(0)
  const [ready, setReady] = useState(false)      // /me 的这一次尝试是否结束
  const [verified, setVerified] = useState(false) // 当前身份是否已被服务端确认
  const [authError, setAuthError] = useState('')
  /* 认证代次：ref 跨渲染稳定；每次身份落定都 bump，旧 /me 响应随之过期 */
  const authGate = useRef(createAuthGate())

  /* 把「已确认的身份」落进 React 状态与缓存层；身份变化会作废旧缓存与旧请求 */
  const adopt = useCallback((u, isVerified) => {
    // 先推进代次：从这一刻起，期间在途的 /me 响应（成功或失败）全部过期
    authGate.current.bump()
    const id = u && u.id ? u.id : null
    syncPanelAuth(id, isVerified)
    syncHuntsAuth(id)
    writeUserCache(u || null)
    setUserState(u || null)
    setVerified(isVerified)
  }, [])

  // 拉一次 /me 并把结果写回状态；OAuth 回跳后需要重跑一次（Cookie 刚种下）。
  // 普通 mount/登录重试保留账号自身 cache；跨标签恢复可见时再显式作废共享 Cookie
  // 变化前的在途响应与本地私有缓存。
  const refresh = useCallback(() => createAuthRefresher({
    authGate: authGate.current,
    request: () => api('/me'),
    adopt,
    markUnverified: markPanelAuthUnverified,
    setVerified,
    setNotifUnread,
    setAuthError
  })(), [adopt])
  const refreshOnVisible = useCallback(() => createAuthRefresher({
    authGate: authGate.current,
    request: () => api('/me'),
    adopt,
    invalidate: () => { clearPanelCache(); clearHuntsCache() },
    markUnverified: markPanelAuthUnverified,
    setVerified,
    setNotifUnread,
    setAuthError
  })(), [adopt])

  useEffect(() => { refresh().finally(() => setReady(true)) }, [refresh])

  /* /me 失败不再拦页面：继续用上次确认的身份渲染，后台按 5s → 15s → 30s → 60s 退避重试。
     成功（verified=true，含正常未登录）或卸载时停止；重试期间不改变 ready，避免闪加载页。 */
  useEffect(() => {
    if (!ready || verified) return
    let cancelled = false
    let timer = 0
    let attempt = 0
    const schedule = () => {
      const delay = [5000, 15000, 30000, 60000][Math.min(attempt, 3)]
      timer = setTimeout(() => {
        if (cancelled) return
        attempt += 1
        Promise.resolve(refresh()).catch(() => null).finally(() => { if (!cancelled) schedule() })
      }, delay)
    }
    schedule()
    return () => { cancelled = true; clearTimeout(timer) }
  }, [ready, verified, refresh])
  // 所有改用户态的地方（登录、改昵称、退出）都同步写快照
  const setUser = (u) => adopt(u, true)
  return { user, setUser, notifUnread, setNotifUnread, ready, verified, authError, refresh, refreshOnVisible }
}

function IdentityPending() {
  return (
    <main className="folio" aria-busy="true">
      <p className="panel-empty" role="status">{t('identity.loading')}</p>
    </main>
  )
}

/* 受保护页面统一入口：未就绪 → 加载中；没有本地身份 → 去登录。
   /me 失败时不再整页拦截：沿用浏览器里上一次确认过的身份继续渲染，后台静默重试。
   render(user) 仍按账号 key 挂载，账号一换就卸载旧实例。导出是为了让回归测试能断言行为。 */
export function gate({ ready, user, children, render, destination }) {
  if (!ready) return <IdentityPending />
  if (!user) return <Navigate to="/login" replace state={{ destination }} />
  return render ? render(user) : children
}

export default function App({ Home = ClubHome, EditionHeader = ClubHeader }) {
  const { user, setUser, notifUnread, setNotifUnread, ready, verified, refresh, refreshOnVisible } = useUser()
  // OAuth 回跳：后端已经种好会话 Cookie，这里把用户态补上并清掉查询串
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const result = params.get('oauth')
    if (!result) return
    // 清掉 ?oauth=：结果只该被处理一次，刷新不应重复提示
    window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    if (result === 'ok') {
      refresh()
    } else {
      try { sessionStorage.setItem(OAUTH_ERROR_KEY, result) } catch { /* 隐私模式忽略 */ }
      window.location.hash = '#/login'
    }
  }, [])
  // 登录且身份确认后，才在后台预取赛事列表与面板数据：点开「赛事总览 / 成员面板 / 管理后台」时直接出内容。
  // 身份未确认（verified=false）时暂不发预取；页面本身仍按本地快照渲染，等后台重试成功再补预取。
  useEffect(() => {
    if (!ready) return
    if (!verified) return
    if (user) {
      prefetchHunts(user.id)
      prefetchPanel(user)
    } else {
      // 正常的 200 {user:null}：缓存层已随身份变化作废，这里再兜底清一次
      clearHuntsCache()
      clearPanelCache()
    }
  }, [user, ready, verified])

  // 切回标签页时重新确认完整身份，而不只是更新未读数：共享 Cookie 可能已由
  // 另一个标签页切换，refresh 会先隐藏旧身份内容，并在 /me 确认后同步新身份。
  useEffect(() => {
    if (!user) return
    return bindVisibilityRefresh(document, refreshOnVisible)
  }, [user, refreshOnVisible])

  return (
    <>
      <HashRouter>
        <EditionHeader user={user} staff={isStaff(user)} ready={ready} notifUnread={notifUnread} />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<AuthView mode="login" onLogin={setUser} />} />
          <Route path="/register" element={<AuthView mode="register" onLogin={setUser} />} />
          <Route path="/news" element={<NewsView />} />
          <Route path="/news/:id" element={<NewsView />} />
          {/* key={user.id}：账号一换就强制卸载旧实例、用新实例重新初始化。
               只靠组件内的 useEffect 重置的话，切换后的首个 render 仍会短暂沿用
               A 的 state 渲染一帧；key 让这条窗口在渲染阶段就消失。 */}
          <Route path="/hunts" element={gate({ ready, user, destination:'/hunts', render: (user) => <HuntsView key={user.id} user={user} onNotifRead={() => setNotifUnread(0)} /> })} />
          <Route path="/member" element={gate({ ready, user, destination:'/member', render: (user) => <MemberView key={user.id} user={user} /> })} />
          <Route path="/member/news" element={gate({ ready, user, destination:'/member/news', render: (user) => <MemberNewsView key={user.id} /> })} />
          <Route path="/admin" element={!ready ? <IdentityPending /> : !isStaff(user) ? <Navigate to="/login" replace /> : <AdminView key={user.id} user={user} />} />
          <Route path="/account" element={gate({ ready, user, destination:'/account', render: (user) => <AccountView key={user.id} user={user} setUser={setUser} /> })} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </>
  )
}
