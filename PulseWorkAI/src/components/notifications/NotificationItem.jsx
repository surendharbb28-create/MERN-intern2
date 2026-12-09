import { useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { setUserStatus } from '@/services/userService'
import { timeAgo } from '@/utils/format'

export function NotificationItem({ notification, onRead }) {
  const performer = notification.performedBy?.fullName || 'A teammate'
  const [decision, setDecision] = useState('')
  const [decisionError, setDecisionError] = useState('')
  const [savingDecision, setSavingDecision] = useState(false)

  const decideApproval = async (accountStatus) => {
    const userId = notification.targetUser?._id || notification.targetUser
    if (!userId) return
    setSavingDecision(true)
    setDecisionError('')
    try {
      await setUserStatus(userId, accountStatus)
      setDecision(accountStatus === 'Active' ? 'Approved' : 'Denied')
      await onRead(notification._id)
    } catch (error) {
      setDecisionError(error.message)
    } finally {
      setSavingDecision(false)
    }
  }

  return (
    <li className={`border-b border-[#efe5d9] px-4 py-3 last:border-b-0 ${notification.isRead ? 'bg-white' : 'bg-[#f7efe5]'}`}>
      <div className="flex items-start gap-3">
        <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-transparent' : 'bg-[#a86c3b]'}`} />
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-5 text-[#493629]">{notification.message}</p>
          <p className="mt-1 text-xs text-[#9b8879]">{performer} · {timeAgo(notification.createdAt)}</p>
          {notification.type === 'user.pending_approval' && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {decision ? (
                <span className="text-xs font-medium text-emerald-700">{decision}</span>
              ) : (
                <>
                  <Button type="button" size="sm" disabled={savingDecision} onClick={() => decideApproval('Active')}>
                    Approve
                  </Button>
                  <Button type="button" size="sm" variant="outline" disabled={savingDecision} onClick={() => decideApproval('Inactive')}>
                    Deny
                  </Button>
                </>
              )}
            </div>
          )}
          {decisionError && <p role="alert" className="mt-2 text-xs text-rose-700">{decisionError}</p>}
        </div>
        {!notification.isRead && (
          <button type="button" onClick={() => onRead(notification._id)} aria-label="Mark notification as read" className="rounded-md p-1 text-[#754a2a] hover:bg-[#efe5d9]">
            <Check className="h-4 w-4" />
          </button>
        )}
      </div>
    </li>
  )
}
