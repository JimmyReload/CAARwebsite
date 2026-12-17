import { useLayoutEffect, useRef } from 'react'
import { t } from '../i18n'
import { fmtDateTime } from '../time'

// 等消息写进 DOM 再滚动。向上翻旧消息时不抢走阅读位置。
export default function ChatHistory({ messages, staff = false, children }) {
  const box = useRef(null)
  const follow = useRef(true)
  const last = messages.at(-1)
  const own = staff ? 'to_user' : 'to_staff'

  useLayoutEffect(() => {
    const element = box.current
    if (!last || last.direction === own) follow.current = true
    const sync = () => {
      if (follow.current) element.scrollTop = element.scrollHeight
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(element)
    return () => observer.disconnect()
  }, [last, own])

  function onScroll({currentTarget: el}) {
    follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24
  }
  function sender(message) {
    if (message.direction === 'to_user') return t('member.staff')
    return staff ? message.sender_name + t('admin.roleMemberSuffix') : t('member.me')
  }

  return <div ref={box} className="chat-box" role="log" tabIndex={0}
    aria-label={t(staff ? 'admin.tabs.conv' : 'member.inbox')} onScroll={onScroll}>
    {children}
    {messages.map(m =>
      <div key={m.id} className={'chat-msg ' + (m.direction === own ? 'chat-msg--me' : 'chat-msg--staff')}>
        <div className="chat-bubble">{m.content}</div>
        <span className="chat-meta">{sender(m)} · {fmtDateTime(m.created_at)}</span>
      </div>
    )}
  </div>
}
