import { useState } from 'react'
import { Check, Clipboard, LoaderCircle, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import api from '@/services/api'

const MAX_DESCRIPTION_LENGTH = 4000

export function AITaskSummarizer() {
  const [description, setDescription] = useState('')
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const generateSummary = async (event) => {
    event.preventDefault()
    const trimmedDescription = description.trim()
    setError('')
    setSummary('')
    setCopied(false)

    if (!trimmedDescription) {
      setError('Enter a task description to summarize.')
      return
    }
    if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
      setError(`Keep the description under ${MAX_DESCRIPTION_LENGTH} characters.`)
      return
    }

    setLoading(true)
    try {
      const response = await api.post('/ai/summarize', { description: trimmedDescription }, { timeout: 30000 })
      setSummary(response.data.summary)
    } catch (requestError) {
      setError(requestError.message || 'Could not generate a summary. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access is unavailable in this browser.')
    }
  }

  return (
    <Card className="border-[#e7d9ca]">
      <CardHeader className="flex-row items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3e8da] text-[#754a2a]">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <CardTitle className="text-base">AI task summarizer</CardTitle>
          <p className="mt-1 text-sm text-[#755f4e]">Turn a task brief into a concise summary.</p>
        </div>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={generateSummary}>
          <label className="sr-only" htmlFor="ai-task-description">Task description</label>
          <textarea
            id="ai-task-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={MAX_DESCRIPTION_LENGTH + 1}
            rows={4}
            placeholder="Describe the work to be done..."
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'ai-summary-error' : 'ai-summary-count'}
            className="w-full resize-y rounded-lg border border-[#decdbb] bg-[#fffdfa] px-3 py-2.5 text-sm text-[#38281f] outline-none transition focus:border-[#9b6b42] focus:ring-2 focus:ring-[#9b6b42]/20 placeholder:text-[#9b8879]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p id="ai-summary-count" className="text-xs text-[#8a7666]">{description.length}/{MAX_DESCRIPTION_LENGTH}</p>
            <Button type="submit" disabled={loading}>
              {loading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
              {loading ? 'Generating...' : 'Generate AI summary'}
            </Button>
          </div>
        </form>

        {error && <p id="ai-summary-error" role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}

        {summary && (
          <div className="mt-5 border-t border-[#efe5d9] pt-4" aria-live="polite">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#38281f]">Generated summary</h4>
                <p className="mt-2 text-sm leading-relaxed text-[#493629]">{summary}</p>
              </div>
              <Button type="button" variant="outline" size="icon" title="Copy summary" aria-label="Copy summary" onClick={copySummary}>
                {copied ? <Check aria-hidden="true" /> : <Clipboard aria-hidden="true" />}
              </Button>
            </div>
            {copied && <span className="sr-only" role="status">Summary copied.</span>}
          </div>
        )}
      </CardContent>
    </Card>
  )
}