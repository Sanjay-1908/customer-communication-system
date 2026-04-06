import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  Squares2X2Icon, TicketIcon, ChatBubbleLeftRightIcon, 
  UsersIcon, EnvelopeIcon, UserCircleIcon, UserGroupIcon, ArrowLeftOnRectangleIcon 
} from '@heroicons/react/24/outline';
import { Avatar, Badge } from '../ui';

const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [
      { name: 'Dashboard', path: '/app', icon: Squares2X2Icon, exact: true }
    ]
  },
  {
    label: 'SUPPORT',
    items: [
      { name: 'Tickets', path: '/app/tickets', icon: TicketIcon },
      { name: 'Live Message', path: '/app/chats', icon: ChatBubbleLeftRightIcon }
    ]
  },
  {
    label: 'CRM',
    items: [
      { name: 'Customers', path: '/app/customers', icon: UsersIcon }
    ]
  },
  {
    label: 'ADMIN',
    items: [
      { name: 'Team', path: '/app/users', icon: UserGroupIcon, adminOnly: true },
      { name: 'Profile', path: '/app/profile', icon: UserCircleIcon }
    ]
  }
];

const cx = (...classes) => classes.filter(Boolean).join(' ');

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  return (
    <>
      {/* Mobile overlay */}
      {open && <div className="fixed inset-0 bg-base/80 z-40 backdrop-blur-sm lg:hidden" onClick={() => onClose()} />}
      
      <aside className={cx(
        "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-base flex flex-col transition-transform duration-300 lg:transform-none border-r border-border",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Subtle animated gradient border on the right */}
        <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-border-active to-transparent opacity-50 pointer-events-none" />

        {/* Logo Area */}
        <div className="h-20 flex items-center px-6 gap-3 flex-shrink-0 border-b border-border/50">
          <img src="/logo.png" alt="Connect X Logo" className="w-10 h-10 object-contain rounded-xl shadow-glow bg-white p-0.5" />
          <div className="flex flex-col">
            <span className="text-lg font-bold text-primary leading-none">ConnectX</span>
            <span className="text-xs text-muted mt-1 leading-none">Enterprise Support</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-8">
          {NAV_GROUPS.map((group, i) => {
            const items = group.items.filter(item => !item.adminOnly || user?.role === 'admin');
            if (items.length === 0) return null;
            return (
              <div key={i}>
                <h3 className="px-3 text-[11px] font-bold text-muted uppercase tracking-wider mb-3">{group.label}</h3>
                <div className="space-y-1">
                  {items.map((item) => (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      end={item.exact}
                      onClick={() => onClose()}
                      className={({ isActive }) => cx(
                        "flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-all duration-200 group relative",
                        isActive 
                          ? "bg-gradient-to-r from-accent to-violet-500 text-white shadow-glow" 
                          : "text-secondary hover:text-primary hover:bg-hover"
                      )}
                    >
                      <item.icon className="w-5 h-5 opacity-80 group-hover:opacity-100 transition-opacity" />
                      {item.name}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 flex-shrink-0 border-t border-border bg-base">
          <div className="flex items-center gap-3">
            <Avatar name={user?.name} size="md" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-primary truncate leading-tight">{user?.name}</p>
              <Badge color={user?.role === 'admin' ? 'purple' : 'indigo'} className="mt-1">
                {user?.role === 'admin' ? 'Admin' : 'Agent'}
              </Badge>
            </div>
            <button
              onClick={logout}
              className="p-2 text-secondary hover:text-danger hover:bg-danger/10 rounded-lg transition-colors"
              title="Logout"
            >
              <ArrowLeftOnRectangleIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
