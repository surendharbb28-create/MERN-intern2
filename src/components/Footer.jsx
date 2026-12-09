import { Link } from 'react-router-dom'
import { Logo } from '@/components/Logo'

/**
 * Minimal SaaS footer for PulseWorks-AI.
 */
export function Footer() {
  return (
    <footer className="border-t border-[#e7d9ca] bg-[#f7f3ed]/90">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
        <Logo />
        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-[#755f4e]">
          <Link to="/" className="transition-colors hover:text-[#38281f]">
            Home
          </Link>
          <Link to="/#features" className="transition-colors hover:text-[#38281f]">
            Features
          </Link>
          <Link to="/login" className="transition-colors hover:text-[#38281f]">
            Login
          </Link>
          <Link to="/register" className="transition-colors hover:text-[#38281f]">
            Register
          </Link>
        </div>
        <p className="text-xs text-[#9b8879]">
          © {new Date().getFullYear()} PulseWorks-AI. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
