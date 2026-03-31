import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import api from '@/services/api'
import { socket } from '@/services/socket'
import { useAuth } from '@/context/AuthContext'

const NotificationContext = createContext(null)

const mergeNewest = (items, next) => [next, ...items.filter((item) => item._id !== next._id)]

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth()
  const userId = user?._id
  const [notifications, setNotifications] = useState([])
  const [activities, setActivities] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notificationLoading, setNotificationLoading] = useState(false)
  const [activityLoading, setActivityLoading] = useState(false)
  const [activityPage, setActivityPage] = useState(1)
  const [activityHasMore, setActivityHasMore] = useState(false)
  const [error, setError] = useState('')
  const hasConnected = useRef(false)
  const seenNotifications = useRef(new Set())

  useEffect(() => {
    const reset = () => {
      setNotifications([])
      setActivities([])
      setUnreadCount(0)
      seenNotifications.current.clear()
      setActivityPage(1)
      setActivityHasMore(false)
      setError('')
    }
    window.addEventListener('pulseworks:notifications-reset', reset)
    return () => window.removeEventListener('pulseworks:notifications-reset', reset)
  }, [])

  const loadNotifications = useCallback(async () => {
    setNotificationLoading(true)
    setError('')
    try {
      const { data } = await api.get('/notifications?limit=20')
      seenNotifications.current = new Set(data.data.map((item) => item._id))
      setNotifications(data.data)
      setUnreadCount(data.unreadCount)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setNotificationLoading(false)
    }
  }, [])

  const loadActivities = useCallback(async (page = 1) => {
    setActivityLoading(true)
    try {
      const { data } = await api.get(`/activities?page=${page}&limit=6`)
      setActivities((current) => page === 1 ? data.data : [...current, ...data.data])
      setActivityPage(data.page)
      setActivityHasMore(data.page < data.pages)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setActivityLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      socket.disconnect()
      return undefined
    }

    let active = true
    queueMicrotask(() => {
      if (active) {
        loadNotifications()
        loadActivities(1)
      }
    })
    const handleConnect = () => {
      if (hasConnected.current) {
        loadNotifications()
        loadActivities(1)
      }
      hasConnected.current = true
    }
    const handleNotification = (notification) => {
      if (seenNotifications.current.has(notification._id)) return
      seenNotifications.current.add(notification._id)
      setNotifications((current) => mergeNewest(current, notification).slice(0, 20))
      setUnreadCount((count) => count + (notification.isRead ? 0 : 1))
    }
    const handleActivity = (activity) => setActivities((current) => mergeNewest(current, activity))
    const handleCount = ({ unreadCount: count }) => setUnreadCount(count)
    const handleRead = ({ id, all }) => {
      setNotifications((current) => current.map((item) => all || item._id === id ? { ...item, isRead: true } : item))
    }
    socket.on('notification:new', handleNotification)
    socket.on('activity:new', handleActivity)
    socket.on('notification:count', handleCount)
    socket.on('notification:read', handleRead)
    socket.on('connect', handleConnect)
    socket.connect()

    return () => {
      active = false
      socket.off('notification:new', handleNotification)
      socket.off('activity:new', handleActivity)
      socket.off('notification:count', handleCount)
      socket.off('notification:read', handleRead)
      socket.off('connect', handleConnect)
      socket.disconnect()
    }
  }, [isAuthenticated, userId, loadActivities, loadNotifications])

  const markRead = useCallback(async (id) => {
    const wasRead = notifications.find((item) => item._id === id)?.isRead
    try {
      await api.patch(`/notifications/${id}/read`)
      setNotifications((current) => current.map((item) => item._id === id ? { ...item, isRead: true } : item))
      if (!wasRead) setUnreadCount((count) => Math.max(0, count - 1))
    } catch (requestError) {
      setError(requestError.message)
    }
  }, [notifications])

  const markAllRead = useCallback(async () => {
    try {
      await api.patch('/notifications/read-all')
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })))
      setUnreadCount(0)
    } catch (requestError) {
      setError(requestError.message)
    }
  }, [])

  const loadMoreActivities = useCallback(() => {
    if (!activityLoading && activityHasMore) return loadActivities(activityPage + 1)
    return Promise.resolve()
  }, [activityHasMore, activityLoading, activityPage, loadActivities])

  const value = useMemo(() => ({
    notifications,
    activities,
    unreadCount,
    notificationLoading,
    activityLoading,
    activityHasMore,
    error,
    markRead,
    markAllRead,
    loadMoreActivities,
  }), [notifications, activities, unreadCount, notificationLoading, activityLoading, activityHasMore, error, markRead, markAllRead, loadMoreActivities])

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) throw new Error('useNotifications must be used inside <NotificationProvider>')
  return context
}
