import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../services/api'
import { 
  StatusBadge, PriorityBadge, EmptyState, Skeleton, Drawer, Avatar, 
  Button, Input, Select, Card, Badge, PageHeader 
} from '../components/ui'
import toast from 'react-hot-toast'
import { 
  MagnifyingGlassIcon, FunnelIcon, XMarkIcon, 
  TagIcon, BuildingOfficeIcon, UserIcon, Bars3CenterLeftIcon, PlusIcon,
  TicketIcon
} from '@heroicons/react/24/outline'

export default function Tickets() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  
  // Filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState({ status: '', priority: '', category: '' })
  
  // Create / Form state
  const [showCreate, setShowCreate] = useState(searchParams.get('new') === 'true')
  const [customers, setCustomers] = useState([])
  const [users, setUsers] = useState([])
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', category: 'general', customer: '', assignedTo: '' })
  const [creating, setCreating] = useState(false)

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filters.status) params.append('status', filters.status)
      if (filters.priority) params.append('priority', filters.priority)
      if (filters.category) params.append('category', filters.category)
      const { data } = await api.get(`/tickets?${params.toString()}`)
      setTickets(data.tickets)
    } catch (err) {
      toast.error('Failed to fetch tickets')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { fetchTickets() }, [fetchTickets])
  useEffect(() => {
    Promise.all([api.get('/customers'), api.get('/users')]).then(([c, u]) => {
      setCustomers(c.data.customers)
      setUsers(u.data.users)
    }).catch(err => console.warn('Tickets fetch error:', err.message))
  }, [])
  useEffect(() => {
    if (searchParams.get('new') === 'true') setShowCreate(true)
  }, [searchParams])

  const handleCloseCreate = () => {
    setShowCreate(false)
    if (searchParams.get('new')) {
      searchParams.delete('new')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      await api.post('/tickets', form)
      toast.success('Ticket created successfully')
      handleCloseCreate()
      setForm({ title: '', description: '', priority: 'medium', category: 'general', customer: '', assignedTo: '' })
      fetchTickets()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Creation failed')
    } finally {
      setCreating(false)
    }
  }

  // Derived state
  const filteredTickets = tickets.filter(t => 
    searchQuery === '' || 
    (t.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
    (t.ticketNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.customer?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  const activeFilterCount = Object.values(filters).filter(v => v !== '').length

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto animate-fade-in flex flex-col h-[calc(100vh-80px)]">
      
      {/* PAGE HEADER */}
      <PageHeader 
        title={
          <div className="flex items-center gap-3">
            Tickets <Badge color="indigo">{tickets.length}</Badge>
          </div>
        }
        subtitle="Manage and prioritize customer queries."
        action={
          user?.role === 'customer' && (
            <Button onClick={() => setShowCreate(true)}>
              <PlusIcon className="w-5 h-5" /> New Ticket
            </Button>
          )
        }
      />

      {/* FILTER BAR */}
      <Card className="p-4 flex-shrink-0">
        <div className="space-y-4">
          <Input 
            icon={MagnifyingGlassIcon} 
            placeholder="Search tickets by ID, title, or customer name..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-secondary mr-2">
              <FunnelIcon className="w-4 h-4" /> Filters
            </div>
            <select 
              className="bg-base border border-border text-primary text-sm rounded-lg px-3 py-1.5 focus-ring appearance-none min-w-[120px]"
              value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}
            >
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="waiting">Waiting</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select 
              className="bg-base border border-border text-primary text-sm rounded-lg px-3 py-1.5 focus-ring appearance-none min-w-[120px]"
              value={filters.priority} onChange={e => setFilters({...filters, priority: e.target.value})}
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <select 
              className="bg-base border border-border text-primary text-sm rounded-lg px-3 py-1.5 focus-ring appearance-none min-w-[120px]"
              value={filters.category} onChange={e => setFilters({...filters, category: e.target.value})}
            >
              <option value="">All Categories</option>
              <option value="general">General</option>
              <option value="technical">Technical</option>
              <option value="billing">Billing</option>
              <option value="feature_request">Feature Request</option>
            </select>
            
            {activeFilterCount > 0 && (
              <button 
                onClick={() => setFilters({ status: '', priority: '', category: '' })}
                className="text-xs text-accent hover:text-accent-hover font-medium ml-2 transition-colors"
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* TICKET TABLE */}
      <Card className="flex-1 overflow-hidden flex flex-col relative min-h-0">
        <div className="overflow-auto flex-1 relative">
          <table className="w-full text-sm text-left">
            <thead className="sticky top-0 z-10 bg-surface shadow-sm before:content-[''] before:absolute before:inset-0 before:border-b before:border-border">
              <tr className="text-xs uppercase tracking-wider text-muted font-semibold">
                <th className="px-6 py-4 whitespace-nowrap">ID</th>
                <th className="px-6 py-4">Title & Category</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4 whitespace-nowrap">Priority</th>
                <th className="px-6 py-4 whitespace-nowrap">Status</th>
                <th className="px-6 py-4 whitespace-nowrap">Agent</th>
                <th className="px-6 py-4 text-right whitespace-nowrap">Age</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={`sk-${i}`}><td colSpan={7} className="px-6 py-4"><Skeleton className="h-10" /></td></tr>
                ))
              ) : filteredTickets.length > 0 ? (
                filteredTickets.map(ticket => (
                  <tr 
                    key={ticket._id}
                    onClick={() => navigate(`/app/tickets/${ticket._id}`)}
                    className="hover:bg-hover group cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 font-mono text-xs text-secondary border-l-2 border-transparent group-hover:border-accent group-hover:bg-accent/5">
                      {ticket.ticketNumber}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-primary truncate max-w-[300px]">{ticket.title}</p>
                      <p className="text-xs text-muted capitalize truncate mt-0.5">{(ticket.category || 'general').replace('_', ' ')}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={ticket.customer?.name} size="sm" />
                        <div>
                          <p className="font-medium text-primary text-sm truncate">{ticket.customer?.name}</p>
                          <p className="text-xs text-muted truncate">{ticket.customer?.company || 'No Company'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4"><PriorityBadge priority={ticket.priority} /></td>
                    <td className="px-6 py-4"><StatusBadge status={ticket.status} /></td>
                    <td className="px-6 py-4">
                      {ticket.assignedTo ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={ticket.assignedTo.name} size="sm" />
                          <span className="text-sm text-secondary">{ticket.assignedTo?.name ? ticket.assignedTo.name.split(' ')[0] : ''}</span>
                        </div>
                      ) : (
                        <span className="text-xs italic text-muted">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right text-xs text-secondary whitespace-nowrap">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-0">
                    <div className="py-24">
                      <EmptyState 
                        icon={TicketIcon} 
                        title="No tickets found" 
                        description="There are no tickets matching your current search and filter criteria." 
                        action={
                          <Button variant="ghost" onClick={() => {setSearchQuery(''); setFilters({ status: '', priority: '', category: '' })}}>
                            Clear all filters
                          </Button>
                        }
                      />
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination placeholder */}
        <div className="p-4 border-t border-border flex justify-end flex-shrink-0 bg-base/50">
          <div className="flex items-center gap-2">
            <button className="px-3 py-1 text-sm border border-border text-secondary rounded-lg hover:bg-hover hover:text-primary transition-colors disabled:opacity-50">Prev</button>
            <button className="px-3 py-1 text-sm bg-accent text-white rounded-lg shadow-glow">1</button>
            <button className="px-3 py-1 text-sm border border-border text-secondary rounded-lg hover:bg-hover hover:text-primary transition-colors disabled:opacity-50">Next</button>
          </div>
        </div>
      </Card>

      {/* CREATE TICKET DRAWER */}
      <Drawer
        open={showCreate}
        onClose={handleCloseCreate}
        title="Create New Ticket"
        footer={<>
          <Button variant="ghost" onClick={handleCloseCreate}>Cancel</Button>
          <Button onClick={handleCreate} loading={creating}>Create Ticket</Button>
        </>}
      >
        <form className="space-y-8" id="create-ticket-form" onSubmit={handleCreate}>
          
          <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-muted uppercase tracking-wider border-b border-border/50 pb-2">Basic Info</h3>
            <Input 
              label="Ticket Title" 
              required 
              icon={TagIcon}
              value={form.title} onChange={e => setForm({...form, title: e.target.value})} 
              placeholder="e.g. Cannot access dashboard"
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-secondary">Description</label>
              <textarea 
                required 
                className="w-full bg-base border border-border rounded-lg text-primary text-sm focus-ring placeholder-muted px-4 py-3 min-h-[120px] resize-y"
                value={form.description} onChange={e => setForm({...form, description: e.target.value})}
                placeholder="Detailed description of the issue..."
              />
            </div>
            <Select 
              label="Customer" 
              required 
              icon={UserIcon}
              value={form.customer} onChange={e => setForm({...form, customer: e.target.value})}
            >
              <option value="" disabled>Select a customer</option>
              {customers.map(c => <option key={c._id} value={c._id}>{c.name} ({c.company})</option>)}
            </Select>
          </div>

          <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-muted uppercase tracking-wider border-b border-border/50 pb-2">Classification</h3>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Priority" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
              <Select label="Category" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                <option value="general">General</option>
                <option value="technical">Technical</option>
                <option value="billing">Billing</option>
                <option value="feature_request">Feature Request</option>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-muted uppercase tracking-wider border-b border-border/50 pb-2">Assignment</h3>
            <Select 
              label="Assign To Agent (Optional)" 
              value={form.assignedTo} onChange={e => setForm({...form, assignedTo: e.target.value})}
            >
              <option value="">Unassigned</option>
              {users.filter(u => u.role !== 'viewer').map(u => (
                <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
              ))}
            </Select>
          </div>
        </form>
      </Drawer>
    </div>
  )
}
