import { useState } from 'react'
import { Menu, PanelLeftClose, UserRound } from 'lucide-react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from '@/components/Sidebar'
import { SystemBanner } from '@/components/SystemBanner'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { useAuth } from '@/context/AuthContext'

const PAGE_TITLES = [
  ['/dashboard', 'Dashboard'],
  ['/tasks/new', 'Create New Task'],
  ['/tasks', 'Tasks'],
  ['/explorer', 'Mock API Explorer'],
  ['/profile', 'Profile'],
  ['/settings', 'Settings'],
  ['/users', 'User Management'],
]

export function DashboardLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const { user } = useAuth()
  const pageTitle = PAGE_TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.[1] || 'Workspace'

  return (
    <div className="relative min-h-screen bg-[#fbf8f3] text-[#3b2a1e]">
      <div className="lg:pl-64"><SystemBanner /></div>
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onNavigate={() => setMobileMenuOpen(false)}
      />

      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e7d9ca] bg-[#fbf8f3]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#e7d9ca] bg-white text-[#493629] hover:bg-[#f4ede3] lg:hidden"
            >
              {mobileMenuOpen ? (
                <PanelLeftClose className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#38281f]">
                {pageTitle}
              </p>
              <p className="hidden text-xs text-[#9b8879] sm:block">
                Your PulseWorks-AI workspace
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            <span className="inline-flex max-w-[50vw] items-center gap-1.5 truncate rounded-full border border-[#dfcbb5] bg-white px-2.5 py-1 text-xs font-semibold text-[#754a2a] sm:max-w-[12rem]">
              <UserRound className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{user?.fullName}</span>
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
