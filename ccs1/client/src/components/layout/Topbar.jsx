import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useSocket } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'
import { Bars3Icon, BellIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import { Button, Avatar } from '../ui'

const BREADCRUMB_MAP = {
  '/app': 'Dashboard',
  '/app/tickets': 'Support Tickets',
  '/app/chats': 'Live Chats',
  '/app/emails': 'Email Inbox',
  '/app/customers': 'Customers Directory',
  '/app/users': 'Team Users',
  '/app/profile': 'My Profile',
}

export default function Topbar({ onMenuClick }) {
  const { notifications } = useSocket()
  const { user } = useAuth()
  const [showNotifs, setShowNotifs] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  // Generate breadcrumb title
  let breadcrumb = 'Overview'
  Object.keys(BREADCRUMB_MAP).forEach(key => {
    if (location.pathname === key || location.pathname.startsWith(key + '/')) {
      breadcrumb = BREADCRUMB_MAP[key];
    }
  })

  return (
    <header className="h-14 bg-base/80 backdrop-blur-xl border-b border-border flex items-center justify-between px-4 sm:px-6 flex-shrink-0 sticky top-0 z-20">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="p-2 -ml-2 rounded-lg text-secondary hover:text-primary hover:bg-hover transition-colors lg:hidden"
        >
          <Bars3Icon className="w-5 h-5" />
        </button>
        
        {/* Breadcrumb */}
        <div className="hidden sm:flex items-center gap-2 text-sm">
          <span className="text-secondary font-medium">ConnectX</span>
          <ChevronRightIcon className="w-4 h-4 text-muted" />
          <span className="text-primary font-semibold">{breadcrumb}</span>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="p-2 rounded-lg text-secondary hover:text-primary hover:bg-hover transition-colors relative focus-ring"
          >
            <BellIcon className="w-5 h-5" />
            {notifications?.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent animate-[pulse_2s_cubic-bezier(0.4,0,0.6,1)_infinite]" />
            )}
          </button>
          
          {showNotifs && (
            <div className="absolute right-0 top-12 w-80 bg-surface border border-border rounded-xl shadow-2xl z-50 overflow-hidden transform transition-all duration-200">
              <div className="px-4 py-3 border-b border-border bg-elevated">
                <h3 className="text-sm font-semibold text-primary">Notifications</h3>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {notifications?.length === 0 ? (
                  <p className="text-sm text-secondary text-center py-6 font-medium">All caught up!</p>
                ) : notifications?.slice(0, 10).map((n, i) => (
                  <div key={i} className="px-4 py-3 hover:bg-hover border-b border-border/50 last:border-0 transition-colors">
                    <p className="text-sm text-primary leading-tight">{n.message}</p>
                    <p className="text-[11px] text-muted mt-1.5 font-medium tracking-wide">{new Date(n.timestamp).toLocaleTimeString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="w-[1px] h-6 bg-border hidden sm:block mx-1" />

        {/* Mini profile dropdown trigger (visual only for now) */}
        <div className="hidden sm:flex items-center gap-2 pr-2">
          <Avatar name={user?.name} size="sm" />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-primary leading-tight">{user?.name}</span>
            <span className="text-[10px] font-medium text-muted leading-tight capitalize">{user?.role}</span>
          </div>
        </div>

        {/* Primary CTA */}
        {user?.role === 'customer' && (
          <Button size="sm" onClick={() => navigate('/app/tickets?new=true')} className="hidden sm:flex ml-1">
            + New Ticket
          </Button>
        )}
      </div>
    </header>
  )
}
