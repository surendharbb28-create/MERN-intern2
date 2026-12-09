import { useEffect, useState } from 'react'
import { Send } from 'lucide-react'
import api from '@/services/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateTime } from '@/utils/format'

export function TaskDiscussion({ taskId }) {
  const [comments, setComments] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/tasks/${taskId}/comments`)
      .then(({ data }) => setComments(data.data))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [taskId])

  const submit = async (event) => {
    event.preventDefault()
    if (!message.trim()) return
    setSaving(true)
    setError('')
    try {
      const { data } = await api.post(`/tasks/${taskId}/comments`, { message })
      setComments((current) => [...current, data.data])
      setMessage('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="border-[#e7d9ca]">
      <CardHeader><CardTitle className="text-base">Task discussion</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        {loading ? <p className="text-sm text-[#755f4e]">Loading discussion…</p> : comments.length === 0 ? (
          <p className="text-sm text-[#755f4e]">No comments yet. Start the discussion.</p>
        ) : (
          <ul className="max-h-80 space-y-3 overflow-y-auto">
            {comments.map((comment) => (
              <li key={comment._id} className="rounded-xl bg-[#f7efe5] p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#38281f]">{comment.performedBy?.fullName || 'Teammate'}</span>
                  <time className="shrink-0 text-xs text-[#9b8879]">{formatDateTime(comment.createdAt)}</time>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-[#493629]">{comment.message}</p>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={submit} className="flex gap-2 border-t border-[#efe5d9] pt-4">
          <label htmlFor="task-comment" className="sr-only">Add a comment</label>
          <input id="task-comment" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} placeholder="Write a comment…" className="h-10 min-w-0 flex-1 rounded-lg border border-[#decdbb] bg-white px-3 text-sm text-[#3b2a1e] outline-none focus:border-[#a86c3b]" />
          <button type="submit" disabled={saving || !message.trim()} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#754a2a] px-3 text-sm font-semibold text-white hover:bg-[#5e3a22] disabled:opacity-50">
            <Send className="h-4 w-4" /><span className="hidden sm:inline">{saving ? 'Sending…' : 'Send'}</span>
          </button>
        </form>
      </CardContent>
    </Card>
  )
}
