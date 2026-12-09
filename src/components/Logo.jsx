import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

/**
 * Brand logo for PulseWorks-AI with a bodybuilder emblem and wordmark.
 */
export function Logo({ className, to = '/' }) {
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#754a2a]',
        className,
      )}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dfcbb5] bg-[#f3e8da] shadow-sm shadow-[#5b3920]/10 transition-transform duration-200 group-hover:scale-105">
        <svg
          aria-hidden="true"
          viewBox="0 0 64 64"
          className="h-10 w-10"
          fill="none"
        >
          <path
            d="M32 3.5 60 55.5H4L32 3.5Z"
            fill="#fffdf9"
            stroke="#754a2a"
            strokeLinejoin="round"
            strokeWidth="2.5"
          />
          <circle cx="32" cy="19" r="3.5" fill="#4a2d1d" />
          <path
            d="M28.5 26.5c-3.1-1.6-6.4-7-11.4-7-3.2 0-5.3 2-4.8 4.7.4 2.6 3.3 4.3 6.3 3.5-2.1 2.3-1.2 5.9 1.4 6.6 2.9.8 6.3-3.2 9.5-5.2m6 0c3.2 2 6.6 6 9.5 5.2 2.6-.7 3.5-4.3 1.4-6.6 3 .8 5.9-.9 6.3-3.5.5-2.7-1.6-4.7-4.8-4.7-5 0-8.3 5.4-11.4 7"
            stroke="#4a2d1d"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
          <path
            d="M28.5 28.5c-.9 2.7-.7 5.3.8 7.7l-4.2 13h13.8l-4.2-13c1.5-2.4 1.7-5 .8-7.7-1.8-1.7-3.8-2.4-5.5-2.4s-3.7.7-5.5 2.4Z"
            fill="#4a2d1d"
          />
          <path
            d="M28 35c1.2 1.1 2.5 1.6 4 1.6s2.8-.5 4-1.6m-7.2 5.1h6.4m-7.4 4.1h8.4"
            stroke="#f3e8da"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
        </svg>
      </span>
      <span className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-[#38281f]">
        PulseWorks
        <span className="rounded-md border border-[#dfcbb5] bg-[#f3e8da] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#754a2a]">
          AI
        </span>
      </span>
    </Link>
  )
}
