import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Card, Avatar, Button, Spinner, Badge, StatusBadge, PriorityBadge } from '../components/ui'
import toast from 'react-hot-toast'
import { 
  ArrowLeftIcon, BuildingOfficeIcon, EnvelopeIcon, PhoneIcon,
  TicketIcon, ChatBubbleLeftRightIcon, PencilSquareIcon,
  PlusIcon, TrashIcon
} from '@heroicons/react/24/outline'

const cx = (...classes) => classes.filter(Boolean).join(' ')

export default function CustomerDetail() {
  const { user } = useAuth()
  const { id } = useParams()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('tickets')
  
  // Custom states for tabs
  const [tickets, setTickets] = useState([])
  const [chats, setChats] = useState([])
  const [emails, setEmails] = useState([]) 
  const [noteText, setNoteText] = useState('')

  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const { data } = await api.get(`/customers/${id}`)
        setCustomer(data.customer)
        if (data.tickets) setTickets(data.tickets)
        if (data.chats) setChats(data.chats)
        setNoteText(data.customer?.notes || '')
      } catch (err) {
        toast.error('Customer not found')
        navigate('/app/customers')
      } finally {
        setLoading(false)
      }
    }
    fetchCustomerData()
  }, [id, navigate])

  const handleSaveNote = async () => {
    if (!customer) return
    if (noteText === customer.notes) return
    try {
      await api.put(`/customers/${id}`, { notes: noteText })
      setCustomer({ ...customer, notes: noteText })
      toast.success('Notes automatically saved')
    } catch (err) {
      toast.error('Failed to save notes')
    }
  }

  const handleDeleteCustomer = async () => {
    if (!window.confirm(`Are you sure you want to permanently delete customer ${customer.name}? This action cannot be undone.`)) return
    try {
      await api.delete(`/customers/${id}`)
      toast.success('Customer deleted successfully')
      navigate('/app/customers')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete customer')
    }
  }

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>
  if (!customer) return null

  const TABS = [
    { id: 'tickets', label: 'Tickets', count: tickets.length || customer.totalTickets },
    { id: 'chats', label: 'Chats', count: chats.length || customer.activeChatsCount || 0 },
    { id: 'feedback', label: 'Feedback History', count: chats.filter(c => c.feedback).length },
    { id: 'notes', label: 'Internal Notes' },
  ]

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 animate-fade-in pb-12 w-full">
      
      <button onClick={() => navigate('/app/customers')} className="flex items-center gap-2 text-sm font-medium text-secondary hover:text-primary transition-colors focus-ring rounded-lg px-2 py-1 -ml-2 w-fit mb-4">
        <ArrowLeftIcon className="w-4 h-4" /> Back to Directory
      </button>

      {/* HERO SECTION */}
      <Card className="overflow-hidden border-border/50 shadow-2xl">
        {/* Banner */}
        <div className="h-36 w-full bg-gradient-to-r from-accent/30 via-violet-500/10 to-transparent relative border-b border-border/30">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20"></div>
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-surface to-transparent pointer-events-none" />
        </div>
        
        <div className="px-5 sm:px-8 pb-8">
          {/* Avatar overlap */}
          <div className="relative -mt-12 flex justify-between items-end mb-6 z-10 block sm:flex">
            <div className="p-1.5 bg-surface rounded-full shadow-2xl border border-border bg-clip-padding">
              <Avatar name={customer.name} size="xl" />
            </div>
            
            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 mt-4 sm:mt-0">
              {user?.role !== 'admin' && (
                <>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/app/tickets?new=true&cust=${customer._id}`)}>
                    <TicketIcon className="w-4 h-4" /> New Ticket
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/app/chats?cust=${customer._id}`)}>
                    <ChatBubbleLeftRightIcon className="w-4 h-4" /> Start Chat
                  </Button>
                </>
              )}
              {user?.role === 'admin' && (
                <button onClick={handleDeleteCustomer} className="p-2 border border-red-500/50 bg-red-500/10 hover:bg-red-500 hover:text-white rounded-lg text-red-500 transition-all shadow-sm" title="Delete Customer">
                  <TrashIcon className="w-5 h-5" />
                </button>
              )}

              <button className="p-2 bg-elevated hover:bg-hover border border-border rounded-lg text-secondary hover:text-primary transition-all shadow-sm">
                <PencilSquareIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col xl:flex-row gap-10 xl:gap-6 justify-between items-start">
            {/* Identity */}
            <div className="space-y-5 max-w-xl">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight leading-tight">{customer.name}</h1>
                  <span className={cx("w-3 h-3 rounded-full shadow-glow", customer.status === 'active' ? 'bg-green-500' : 'bg-gray-500')} />
                </div>
                <p className="text-base text-secondary flex items-center gap-2 font-medium">
                  <BuildingOfficeIcon className="w-5 h-5 text-muted" /> {customer.company || 'Individual Client'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8 text-[15px] bg-base/50 p-4 rounded-xl border border-border/50">
                <div className="flex items-center gap-2.5 text-secondary">
                  <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center border border-border/50 shadow-inner">
                    <EnvelopeIcon className="w-4 h-4 text-muted" />
                  </div>
                  <a href={`mailto:${customer.email}`} className="hover:text-accent font-semibold transition-colors">{customer.email}</a>
                </div>
                <div className="flex items-center gap-2.5 text-secondary">
                  <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center border border-border/50 shadow-inner">
                    <PhoneIcon className="w-4 h-4 text-muted" />
                  </div>
                  <span className="font-semibold">{customer.phone || 'No phone'}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {customer.tags?.map(tag => (
                  <span key={tag} className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest bg-elevated text-secondary rounded-lg border border-border/50 shadow-sm">
                    {tag}
                  </span>
                ))}
                {(!customer.tags || customer.tags.length === 0) && (
                  <span className="text-xs text-muted italic font-medium bg-base border border-border px-3 py-1 rounded-lg">No tags assigned</span>
                )}
              </div>
            </div>

            {/* Stats Row */}
            <div className="flex gap-6 lg:gap-10 bg-base/80 p-6 sm:p-8 rounded-2xl border border-border border-b-border-active/30 shadow-inner w-full xl:w-auto overflow-x-auto">
              <div className="flex flex-col justify-center min-w-[70px]">
                <span className="text-3xl font-extrabold text-primary">{customer.totalTickets || 0}</span>
                <span className="text-[10px] font-bold text-muted uppercase tracking-wider mt-2 flex items-center gap-1.5"><TicketIcon className="w-3.5 h-3.5" /> Total Tickets</span>
              </div>
              <div className="w-px bg-border/80" />
              <div className="flex flex-col justify-center min-w-[70px]">
                <span className="text-3xl font-extrabold text-success">{customer.resolvedTickets || 0}</span>
                <span className="text-[10px] font-bold text-muted uppercase tracking-wider mt-2 flex items-center gap-1.5"><ChatBubbleLeftRightIcon className="w-3.5 h-3.5" /> Resolved</span>
              </div>
              <div className="w-px bg-border/80" />
              <div className="flex flex-col justify-center min-w-[80px]">
                <span className="text-xl font-bold text-primary flex h-9 items-end pb-0.5">
                  {new Date(customer.createdAt).getFullYear()}
                </span>
                <span className="text-[10px] font-bold text-muted uppercase tracking-wider mt-2">Member Since</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* TABS */}
      <div className="border-b border-border relative z-10 w-full overflow-x-auto scroolbar-hide">
        <nav className="-mb-px flex space-x-2 sm:space-x-8 min-w-max px-1">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cx(
                "whitespace-nowrap py-4 px-3 border-b-2 font-bold text-sm transition-all flex items-center gap-2",
                activeTab === tab.id
                  ? "border-accent text-accent"
                  : "border-transparent text-secondary hover:text-primary hover:border-border-active"
              )}
            >
              <span className="tracking-wide uppercase text-[12px]">{tab.label}</span>
              {tab.count !== undefined && (
                <span className={cx(
                  "py-0.5 px-2 rounded-md text-[10px] tracking-wider transition-colors border", 
                  activeTab === tab.id ? "bg-accent/10 border-accent/20 text-accent font-extrabold" : "bg-elevated border-border text-muted font-bold"
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* TAB CONTENT */}
      <div className="pt-2 animate-fade-in relative z-0">
        {activeTab === 'tickets' && (
          <Card className="overflow-hidden">
             {tickets.length === 0 ? (
               <div className="p-20 text-center flex flex-col items-center justify-center">
                 <TicketIcon className="w-12 h-12 text-muted mb-4 opacity-50" />
                 <p className="text-sm font-medium text-secondary">No tickets associated with this customer.</p>
               </div>
             ) : (
               <div className="overflow-x-auto">
                 <table className="w-full text-sm text-left whitespace-nowrap">
                   <thead className="bg-surface border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted">
                     <tr>
                       <th className="px-6 py-4 w-24">ID</th>
                       <th className="px-6 py-4 w-1/3">Title & Request Details</th>
                       <th className="px-6 py-4 w-32">Status</th>
                       <th className="px-6 py-4 w-32">Priority</th>
                       <th className="px-6 py-4 text-right">Created</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-border/50">
                     {tickets.map(ticket => (
                       <tr key={ticket._id} onClick={() => navigate(`/app/tickets/${ticket._id}`)} className="hover:bg-hover group cursor-pointer transition-colors border-l-2 border-transparent hover:border-accent">
                         <td className="px-6 py-4 font-mono text-[13px] font-medium text-secondary group-hover:text-primary transition-colors align-top">{ticket.ticketNumber}</td>
                         <td className="px-6 py-4 align-top">
                           <div className="font-bold text-primary max-w-lg mb-1">{ticket.title}</div>
                           <div className="text-[13px] text-secondary line-clamp-2 max-w-lg leading-relaxed">{ticket.description}</div>
                         </td>
                         <td className="px-6 py-4 align-top"><StatusBadge status={ticket.status} /></td>
                         <td className="px-6 py-4 align-top"><PriorityBadge priority={ticket.priority} /></td>
                         <td className="px-6 py-4 text-right text-secondary text-xs font-medium align-top">{new Date(ticket.createdAt).toLocaleDateString()}</td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
             )}
          </Card>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-6 max-w-3xl">
            <Card className="p-8 border-l-4 border-l-yellow-500/80 bg-gradient-to-br from-yellow-500/5 to-transparent relative shadow-[0_10px_40px_rgba(234,179,8,0.03)]">
              <h3 className="text-[13px] font-bold text-primary mb-3 flex items-center gap-2 uppercase tracking-wide">
                <PencilSquareIcon className="w-5 h-5 text-yellow-500" /> Executive Notes
              </h3>
              <p className="text-sm text-secondary mb-6 leading-relaxed">These notes are strictly internal and save automatically when you click outside the box.</p>
              
              <div className="relative">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onBlur={handleSaveNote}
                  placeholder="Add VIP details, background context, or important account information here..."
                  className="w-full bg-base border border-border/70 rounded-xl text-[15px] text-primary focus:ring-yellow-500 focus:border-yellow-500 placeholder-muted p-6 min-h-[200px] resize-y shadow-inner transition-colors focus:shadow-[0_0_15px_rgba(234,179,8,0.1)] focus:bg-surface"
                  title="Notes auto-save on blur"
                />
              </div>
              <div className="flex justify-end mt-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted bg-surface px-2.5 py-1 rounded border border-border shadow-sm">Auto-saves on blur</span>
              </div>
            </Card>

            <div className="space-y-4 className=mt-10">
              <h4 className="text-[11px] font-bold text-muted uppercase tracking-wider border-b border-border/50 pb-2">Historical Action Log</h4>
              <div className="p-10 text-center bg-surface/30 rounded-xl border border-dashed border-border text-muted text-sm font-medium shadow-inner">
                No historical pinned notes found for this customer.
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chats' && (
          <Card className="overflow-hidden">
             {chats.length === 0 ? (
               <div className="p-20 text-center flex flex-col items-center justify-center">
                 <ChatBubbleLeftRightIcon className="w-12 h-12 text-muted mb-4 opacity-50" />
                 <p className="text-sm font-medium text-secondary">No chats associated with this customer.</p>
               </div>
             ) : (
               <div className="overflow-x-auto">
                 <table className="w-full text-sm text-left whitespace-nowrap">
                   <thead className="bg-surface border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted">
                     <tr>
                       <th className="px-6 py-4 w-1/2">Last Message</th>
                       <th className="px-6 py-4 w-32">Status</th>
                       <th className="px-6 py-4 text-right">Updated</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-border/50">
                     {chats.map(chat => (
                       <tr key={chat._id} onClick={() => navigate(`/app/chats?cust=${customer._id}`)} className="hover:bg-hover group cursor-pointer transition-colors border-l-2 border-transparent hover:border-accent">
                         <td className="px-6 py-4 align-top">
                           <div className="text-[13px] text-secondary line-clamp-2 max-w-lg leading-relaxed">{chat.lastMessage?.content || "No messages yet"}</div>
                         </td>
                         <td className="px-6 py-4 align-top"><StatusBadge status={chat.status} /></td>
                         <td className="px-6 py-4 text-right text-secondary text-xs font-medium align-top">{new Date(chat.updatedAt || chat.createdAt).toLocaleDateString()}</td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
             )}
          </Card>
        )}

        {activeTab === 'feedback' && (
          <div className="space-y-6 max-w-4xl">
            {chats.filter(c => c.feedback).length === 0 ? (
              <div className="p-20 text-center bg-surface/30 rounded-xl border border-dashed border-border text-muted text-sm font-medium shadow-inner">
                No feedback submitted by this customer yet.
              </div>
            ) : (
              <div className="grid gap-6">
                {chats.filter(c => c.feedback).map(chat => (
                  <Card key={chat._id} className="p-6 border-l-4 border-l-yellow-400 bg-surface/50 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10"><ChatBubbleLeftRightIcon className="w-16 h-16" /></div>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span key={star} className={`text-lg ${chat.feedback.rating >= star ? 'text-yellow-400' : 'text-slate-200'}`}>★</span>
                          ))}
                          <span className="text-sm font-bold text-primary ml-2">{chat.feedback.rating}/5 Rating</span>
                        </div>
                        <p className="text-xs text-muted font-medium uppercase tracking-wider">{new Date(chat.feedback.createdAt).toLocaleString()}</p>
                      </div>
                      <Badge color="gray" className="text-[10px] uppercase">Chat History</Badge>
                    </div>
                    <div className="bg-base/50 p-4 rounded-xl border border-border/50 italic text-secondary text-[15px] leading-relaxed relative z-10">
                      "{chat.feedback.comment || 'No comment provided.'}"
                    </div>
                    <div className="mt-4 flex items-center gap-3 text-xs text-muted font-medium border-t border-border/30 pt-4">
                      <span>Assigned Agent:</span>
                      <div className="flex items-center gap-1.5 text-primary font-bold">
                        <Avatar name={chat.assignedAgent?.name} size="xs" />
                        {chat.assignedAgent?.name || 'Unassigned'}
                      </div>
                      <span className="mx-2">·</span>
                      <span>Topic: {chat.subject}</span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
