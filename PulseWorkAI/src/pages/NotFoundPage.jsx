import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#fbf8f3] px-4 text-center text-[#3b2a1e]">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#754a2a]">
        404 — Page not found
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#38281f] sm:text-4xl">
        This page isn&apos;t in your workspace.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#755f4e]">
        The address may be incorrect or the page may have moved.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Return to Home</Link>
      </Button>
    </main>
  )
}
