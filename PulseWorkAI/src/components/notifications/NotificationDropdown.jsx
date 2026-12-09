import { useNotifications } from '@/context/NotificationContext'
import { NotificationItem } from './NotificationItem'

export function NotificationDropdown() {
  const { notifications, unreadCount, notificationLoading, error, markRead, markAllRead } = useNotifications()

  return (
    <div className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#e7d9ca] bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-[#efe5d9] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[#38281f]">Notifications</h2>
          <p className="text-xs text-[#9b8879]">{unreadCount} unread</p>
        </div>
        <button type="button" onClick={markAllRead} disabled={!unreadCount} className="text-xs font-semibold text-[#754a2a] hover:text-[#38281f] disabled:cursor-not-allowed disabled:opacity-50">
          Mark all as read
        </button>
      </div>
      {error && <p role="alert" className="px-4 py-3 text-xs text-rose-700">{error}</p>}
      {notificationLoading && notifications.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-[#755f4e]">Loading notifications…</p>
      ) : notifications.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-[#755f4e]">You’re all caught up. No notifications yet.</p>
      ) : (
        <ul className="max-h-[min(65vh,28rem)] overflow-y-auto">
          {notifications.map((notification) => <NotificationItem key={notification._id} notification={notification} onRead={markRead} />)}
        </ul>
      )}
    </div>
  )
}
