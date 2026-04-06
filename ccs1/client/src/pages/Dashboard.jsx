import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { 
  TicketIcon, ChatBubbleLeftRightIcon, ExclamationTriangleIcon, 
  CheckBadgeIcon, ArrowPathIcon 
} from '@heroicons/react/24/outline'
import { Card, StatCard, StatusBadge, PriorityBadge, Avatar, Skeleton } from '../components/ui'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    open: 0, chats: 0, urgent: 0, resRate: 0,
    customers: 0, emails: 0, avgTime: '0h'
  })
  const [recentTickets, setRecentTickets] = useState([])
  const [activities, setActivities] = useState([])

  const fetchDashboard = async () => {
    setLoading(true)
    try {
      const [ticketRes, chatRes, custRes, emailRes] = await Promise.all([
        api.get('/tickets?limit=5'),
        api.get('/chats'),
        api.get('/customers'),
        api.get('/emails')
      ])

      const tickets = ticketRes.data.tickets || []
      const chats = chatRes.data.chats || []
      const urgentCount = tickets.filter(t => t.priority === 'urgent').length
      
      setStats({
        open: tickets.filter(t => t.status !== 'resolved' && t.status !== 'closed').length,
        chats: chats.filter(c => c.status === 'active').length,
        urgent: urgentCount,
        resRate: 94, // Mock calculation
        customers: custRes.data.customers?.length || 0,
        avgTime: '2.4h'
      })
      setRecentTickets(tickets)

      // Mock Activity Feed for Demonstration
      setActivities([
        { id: 1, type: 'ticket', icon: '🎫', text: 'New ticket TKT-00001 created by Admin', time: '2h ago', color: 'border-l-info' },
        { id: 2, type: 'resolve', icon: '✅', text: 'TKT-00004 resolved by Bob Smith', time: 'Yesterday', color: 'border-l-success' },
        { id: 3, type: 'chat', icon: '💬', text: 'Live chat started with TechCorp', time: '2 days ago', color: 'border-l-warning' }
      ])
    } catch (err) {
      console.warn('Dashboard fetch error:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDashboard() }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  if (loading) return (
    <div className="space-y-6 max-w-[1600px] mx-auto p-4">
      <Skeleton variant="text" className="h-8 w-64 mb-6" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <Skeleton key={i} variant="card" className="h-40" />)}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Skeleton variant="card" className="xl:col-span-2 h-96" />
        <Skeleton variant="card" className="h-96" />
      </div>
    </div>
  )

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary tracking-tight">{greeting}, {user?.name ? user.name.split(' ')[0] : 'User'} 👋</h1>
          <p className="text-sm text-secondary mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <button onClick={fetchDashboard} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs font-medium text-secondary hover:text-primary hover:border-border-active transition-all focus-ring w-fit">
          <ArrowPathIcon className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Open Tickets" value={stats.open} trend={12} icon={TicketIcon} color="indigo" />
        <StatCard label="Active Chats" value={stats.chats} trend={-5} icon={ChatBubbleLeftRightIcon} color="green" />
        <StatCard label="Urgent Issues" value={stats.urgent} trend={8} icon={ExclamationTriangleIcon} color="red" />
        <StatCard label="Resolution Rate" value={`${stats.resRate}%`} trend={2} icon={CheckBadgeIcon} color="yellow" />
      </div>

      {/* MAIN CONTENT (2/3 + 1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left: Recent Tickets Table */}
        <Card className="xl:col-span-2 flex flex-col">
          <div className="p-5 border-b border-border flex justify-between items-center bg-base/30">
            <h3 className="text-base font-semibold text-primary">Recent Tickets</h3>
            <button onClick={() => navigate('/app/tickets')} className="text-sm text-accent hover:text-accent-hover font-medium flex items-center gap-1">
              View all <span>→</span>
            </button>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-border/50 text-xs uppercase tracking-wider text-muted font-semibold bg-elevated/30">
                  <th className="px-5 py-3">Ticket ID</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3 text-right">Age</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {recentTickets.map(ticket => (
                  <tr 
                    key={ticket._id} 
                    onClick={() => navigate(`/app/tickets/${ticket._id}`)}
                    className="hover:bg-hover cursor-pointer group transition-colors relative"
                  >
                    <td className="px-5 py-4 font-mono text-xs text-secondary border-l-2 border-transparent group-hover:border-accent group-hover:bg-accent/5 transition-all">
                      {ticket.ticketNumber}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={ticket.customer?.name} size="sm" />
                        <div>
                          <p className="font-semibold text-primary">{ticket.customer?.name}</p>
                          <p className="text-xs text-secondary max-w-[200px] truncate">{ticket.title}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={ticket.status} /></td>
                    <td className="px-5 py-4"><PriorityBadge priority={ticket.priority} /></td>
                    <td className="px-5 py-4 text-right text-xs text-muted font-medium">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {recentTickets.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-secondary">No recent tickets found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Right: Stacked Cards */}
        <div className="space-y-6 flex flex-col h-full">
          {/* Tickets by Status */}
          <Card className="p-5 w-full relative bg-base/30">
            <h3 className="text-base font-semibold text-primary mb-4">Tickets by Status</h3>
            <div className="space-y-4">
              {(() => {
                const statusItems = [
                  { label: 'Open', count: stats.open, color: 'bg-info' },
                  { label: 'In Progress', count: 3, color: 'bg-warning' },
                  { label: 'Waiting', count: 2, color: 'bg-gray-500' },
                  { label: 'Resolved', count: 5, color: 'bg-success' }
                ];
                const total = statusItems.reduce((acc, item) => acc + item.count, 0) || 1;
                
                return statusItems.map(s => (
                  <div key={s.label}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium text-secondary">{s.label}</span>
                      <span className="text-primary font-bold">{s.count}</span>
                    </div>
                    <div className="w-full h-2 bg-elevated rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={`h-full ${s.color} rounded-full transition-all duration-500`} 
                        style={{ width: `${(s.count / total) * 100}%` }} 
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>
          </Card>

          {/* Quick Stats */}
          <Card className="p-6 flex-1 w-full bg-gradient-to-br from-surface to-elevated">
            <h3 className="text-base font-semibold text-primary mb-5">Quick Stats</h3>
            <div className="space-y-5">
              <div className="flex justify-between items-end border-b border-border/50 pb-4">
                <p className="text-sm font-medium text-secondary">Total Customers</p>
                <div className="text-right">
                  <span className="text-xs font-bold text-success tracking-wide break-normal bg-success/10 px-2 py-0.5 rounded-full">+14% YoY</span>
                  <p className="text-2xl font-bold text-primary leading-none mt-2">{stats.customers}</p>
                </div>
              </div>

              <div className="flex justify-between items-end">
                <p className="text-sm font-medium text-secondary">Avg Resolution</p>
                <p className="text-2xl font-bold text-primary">{stats.avgTime}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* BOTTOM: Activity Feed */}
      <h3 className="text-base font-bold text-primary mt-10 mb-5 tracking-tight uppercase text-xs">Recent Activity</h3>
      <div className="space-y-3">
        {activities.map(act => (
          <Card key={act.id} className="p-4 hover:border-border-active transition-colors bg-surface/50">
            <div className={`pl-4 border-l-2 ${act.color} flex items-center justify-between gap-4`}>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-elevated flex items-center justify-center text-lg shadow-inner">{act.icon}</div>
                <p className="text-sm text-primary font-medium">{act.text}</p>
              </div>
              <span className="text-xs font-semibold text-muted bg-base px-2.5 py-1 rounded-md border border-border/50">{act.time}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
