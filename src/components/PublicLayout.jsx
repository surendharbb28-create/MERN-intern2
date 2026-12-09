import { Outlet } from 'react-router-dom'
import { SystemBanner } from '@/components/SystemBanner'

export function PublicLayout() {
  return (
    <>
      <SystemBanner />
      <Outlet />
    </>
  )
}
