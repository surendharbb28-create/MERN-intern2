import { Link } from 'react-router-dom'
import { useNotifications } from '@/context/NotificationContext'

const actorName = (activity) => activity.performedBy?.fullName || 'A teammate'

export function ActivityFeed() {
  const { activities, activityLoading, activityHasMore, error, loadMoreActivities } = useNotifications()

  if (activityLoading && activities.length === 0) return <p className="px-6 py-6 text-sm text-[#755f4e]">Loading recent activity…</p>
  if (error && activities.length === 0) return <p role="alert" className="px-6 py-6 text-sm text-rose-700">{error}</p>
  if (!activities.length) return <p className="px-6 py-6 text-sm text-[#755f4e]">No activity yet. Workspace updates will appear here.</p>

  return (
    <div>
      <ul className="divide-y divide-[#efe5d9]">
        {activities.map((activity) => {
          const task = activity.targetTask
          const reference = activity.targetProject?.name || activity.targetTeam?.name || task?.title || activity.targetUser?.fullName
          return (
            <li key={activity._id} className="px-6 py-3">
              <p className="text-sm leading-5 text-[#493629]">
                <span className="font-semibold text-[#38281f]">{actorName(activity)}</span>{' '}{activity.message.replace(`${actorName(activity)} `, '')}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#9b8879]">
                <span>{activity.type.replaceAll('.', ' ')}</span>
                {reference && <span>· {reference}</span>}
                <span>· {new Date(activity.createdAt).toLocaleString()}</span>
                {task?._id && <Link className="font-semibold text-[#754a2a] hover:underline" to={`/tasks/${task._id}`}>Open task</Link>}
              </div>
            </li>
          )
        })}
      </ul>
      {activityHasMore && (
        <div className="border-t border-[#efe5d9] p-3 text-center">
          <button type="button" onClick={loadMoreActivities} disabled={activityLoading} className="text-sm font-semibold text-[#754a2a] hover:text-[#38281f] disabled:opacity-50">
            {activityLoading ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  )
}
