import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Responsive navigation bar shared across Landing, Login, and Register pages.
 */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const handleFeaturesClick = (e) => {
    e.preventDefault()
    setMobileOpen(false)

    if (location.pathname === '/' && location.hash === '#features') {
      const featuresEl = document.getElementById('features')
      if (featuresEl) {
        featuresEl.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    navigate('/#features')
  }

  const isHomeActive = location.pathname === '/' && location.hash !== '#features'
  const isFeaturesActive =
    location.pathname === '/' && location.hash === '#features'

  return (
    <header className="sticky top-0 z-50 border-b border-[#e7d9ca] bg-[#fbf8f3]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          <Link
            to="/"
            className={cn(
              'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
              isHomeActive
                ? 'bg-[#efe5d9] text-[#38281f]'
                : 'text-[#5b4636] hover:bg-[#e9ddcf] hover:text-[#38281f]',
            )}
          >
            Home
          </Link>
          <Link
            to="/#features"
            onClick={handleFeaturesClick}
            className={cn(
              'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
              isFeaturesActive
                ? 'bg-[#efe5d9] text-[#38281f]'
                : 'text-[#5b4636] hover:bg-[#e9ddcf] hover:text-[#38281f]',
            )}
          >
            Features
          </Link>
          <Link
            to="/create-task"
            className={cn(
              'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
              location.pathname === '/create-task'
                ? 'bg-[#efe5d9] text-[#38281f]'
                : 'text-[#5b4636] hover:bg-[#e9ddcf] hover:text-[#38281f]',
            )}
          >
            Create Task
          </Link>
        </nav>

        {/* Desktop auth actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Button
            asChild
            variant={location.pathname === '/login' ? 'secondary' : 'ghost'}
            size="sm"
          >
            <Link to="/login">Login</Link>
          </Button>
          <Link
            to="/register"
            className="rounded-lg px-2 py-2 text-sm font-medium text-[#5b4636] transition-colors hover:text-[#38281f]"
          >
            Register
          </Link>
          <Button asChild size="sm">
            <Link to="/register">Get Started</Link>
          </Button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e7d9ca] bg-white text-[#493629] transition-colors hover:border-[#b89b80] hover:text-[#38281f] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-[#e7d9ca] bg-[#f4ede3]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col space-y-1.5"
          >
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className={cn(
                'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                location.pathname === '/'
                  ? 'bg-[#efe5d9] text-[#38281f]'
                  : 'text-[#5b4636] hover:bg-[#e9ddcf] hover:text-[#38281f]',
              )}
            >
              Home
            </Link>
            <Link
              to="/#features"
              onClick={handleFeaturesClick}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#5b4636] transition-colors hover:bg-[#e9ddcf] hover:text-[#38281f]"
            >
              Features
            </Link>
            <Link
              to="/create-task"
              onClick={() => setMobileOpen(false)}
              className={cn(
                'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                location.pathname === '/create-task'
                  ? 'bg-[#efe5d9] text-[#38281f]'
                  : 'text-[#5b4636] hover:bg-[#e9ddcf] hover:text-[#38281f]',
              )}
            >
              Create Task
            </Link>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <Button asChild variant="outline" className="w-full">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  Login
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  Register
                </Link>
              </Button>
              <Button asChild className="w-full px-2 text-xs">
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  Get Started
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
