
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Card, StatusBadge, PriorityBadge, Avatar, Button, Spinner, Select, Badge } from '../components/ui';
import toast from 'react-hot-toast';
import {
  ArrowLeftIcon, CheckIcon, UserPlusIcon, ClockIcon,
  BuildingOfficeIcon, EnvelopeIcon, PhoneIcon, ChatBubbleLeftIcon, TrashIcon
} from '@heroicons/react/24/outline';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [users, setUsers] = useState([]);

  // Fetch ticket data
  const fetchTicket = async () => {
    try {
      const [{ data }, { data: uData }] = await Promise.all([
        api.get(`/tickets/${id}`),
        api.get('/users')
      ])
      setTicket(data.ticket)
      setUsers(uData.users)
    } catch (err) {
      toast.error('Ticket not found')
      navigate('/app/tickets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchTicket() }, [id]);

  useEffect(() => {
    if (!socket) return;
    const handleTicketUpdate = (updatedTicket) => {
      if (updatedTicket._id === id) {
        setTicket(updatedTicket);
      }
    };
    const handleCommentDeleted = (data) => {
      setTicket(prev => {
        if (prev && prev._id === data.ticketId) {
          return { ...prev, comments: prev.comments.filter(c => c._id !== data.commentId) }
        }
        return prev
      })
    }
    socket.on('ticket:updated', handleTicketUpdate);
    socket.on('ticket:commentDeleted', handleCommentDeleted);
    return () => {
      socket.off('ticket:updated', handleTicketUpdate);
      socket.off('ticket:commentDeleted', handleCommentDeleted);
    };
  }, [socket, id]);

  const handleUpdate = async (updates) => {
    try {
      const { data } = await api.put(`/tickets/${id}`, updates)
      setTicket(data.ticket)
      toast.success('Ticket updated')
    } catch (err) {
      toast.error('Failed to update ticket')
    }
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!comment.trim()) return
    setSubmitting(true)
    try {
      const { data } = await api.post(`/tickets/${id}/comments`, { content: comment, isInternal })
      setTicket(data.ticket)
      setComment('')
      toast.success('Reply submitted')
    } catch (err) {
      toast.error('Failed to submit reply')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return
    try {
      await api.delete(`/tickets/${id}/comments/${commentId}`)
      toast.success('Comment deleted')
    } catch {
      toast.error('Failed to delete comment')
    }
  }

  if (loading) return <div className="flex h-96 items-center justify-center"><Spinner size="lg" /></div>
  if (!ticket) return null

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 animate-fade-in pb-12">
      {/* Back & Breadcrumb */}
      <button onClick={() => navigate('/app/tickets')} className="flex items-center gap-2 text-sm font-medium text-secondary hover:text-primary transition-colors focus-ring rounded-lg px-2 py-1 -ml-2 w-fit">
        <ArrowLeftIcon className="w-4 h-4" /> Back to Tickets
      </button>

      {/* HEADER CARD */}
      <Card className="p-6 border-t-2 border-t-accent shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-4 flex-1">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-mono text-sm font-semibold text-secondary bg-elevated px-2.5 py-1 rounded shadow-inner border border-border">
                  {ticket.ticketNumber}
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight leading-tight">{ticket.title}</h1>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 border-t border-border/50 pt-4">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <Badge color="gray" className="capitalize">{ticket.category.replace('_', ' ')}</Badge>
              <div className="w-[1px] h-4 bg-border hidden sm:block" />
              <div className="flex items-center gap-1.5 text-sm text-secondary">
                <span className="text-primary font-medium">{ticket.createdBy?.name}</span>
                <span className="mx-1">·</span>
                <span>{new Date(ticket.createdAt).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-shrink-0 bg-base/50 p-3 rounded-xl border border-border">
            {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
              <Button onClick={() => handleUpdate({ status: 'resolved' })} className="hidden sm:flex px-6">
                <CheckIcon className="w-5 h-5" /> Resolve
              </Button>
            )}
            <Select 
              value={ticket.status} 
              onChange={(e) => handleUpdate({ status: e.target.value })}
              className="w-[180px] font-medium"
            >
              <option value="open">Set: Open</option>
              <option value="in_progress">Set: In Progress</option>
              <option value="waiting">Set: Waiting</option>
              <option value="resolved">Set: Resolved</option>
              <option value="closed">Set: Closed</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* SPLIT LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* LEFT COMPONENT (65%) */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-7 bg-surface/80">
            <h3 className="text-sm font-bold text-muted uppercase tracking-wider mb-5 border-b border-border/50 pb-3 flex items-center gap-2">
              <ChatBubbleLeftIcon className="w-4 h-4" /> Description
            </h3>
            <div className="prose max-w-none prose-p:text-primary prose-a:text-accent whitespace-pre-wrap text-[15px] leading-relaxed">
              {ticket.description}
            </div>
          </Card>

          {/* Timeline & Comments */}
          <div className="space-y-6 lg:ml-2">
            <h3 className="text-sm font-bold text-muted uppercase tracking-wider mb-6">Activity Feed</h3>
            
            <div className="space-y-6 relative before:absolute before:inset-0 before:ml-[1.1rem] before:-translate-x-px before:h-full before:w-[2px] before:bg-gradient-to-b before:from-border before:to-transparent pt-2">
              {ticket.comments?.map((comment, i) => (
                <div key={i} className="relative flex items-start gap-5 z-10 w-full">
                  <div className="flex-shrink-0 relative z-10 bg-base p-1 rounded-full shadow-[0_0_0_4px_var(--bg-base)] mt-1">
                    <Avatar name={comment.author?.name} size="md" />
                  </div>
                  <Card className={`flex-1 p-5 group relative ${comment.isInternal ? 'bg-[#ffed4a]/5 border-yellow-500/30' : 'bg-surface'} transition-colors`}>
                    <div className="flex justify-between items-start mb-3 border-b border-white/5 pb-3">
                      <div>
                        <p className="font-semibold text-primary">{comment.author?.name}</p>
                        <p className="text-[11px] font-medium text-muted mt-0.5 tracking-wide">{new Date(comment.createdAt).toLocaleString()}</p>
                      </div>
                      {comment.isInternal && <Badge color="yellow" className="bg-yellow-500/20 font-bold tracking-wide">INTERNAL NOTE</Badge>}
                    </div>
                    <div className={`whitespace-pre-wrap text-[15px] leading-relaxed ${comment.isInternal ? 'text-yellow-800' : 'text-primary/90'}`}>
                      {comment.content}
                    </div>
                    {(user?._id === comment.author?._id || user?.role === 'admin') && (
                      <button onClick={() => handleDeleteComment(comment._id)} className="absolute top-4 right-4 p-1.5 opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:bg-red-50 rounded-lg">
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    )}
                  </Card>
                </div>
              ))}
            </div>

            {/* Comment Composer */}
            <Card className={`p-5 mt-8 border-2 transition-all duration-300 ${isInternal ? 'border-yellow-500/30 bg-yellow-500/5 shadow-[0_0_30px_rgba(234,179,8,0.05)]' : 'border-border bg-surface'}`}>
              <form onSubmit={handleAddComment}>
                <div className="flex items-center gap-4 mb-4 border-b border-white/5 pb-4">
                  <Avatar name={user?.name} size="md" />
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input type="radio" checked={!isInternal} onChange={() => setIsInternal(false)} className="text-accent focus:ring-accent bg-base border-border w-4 h-4" />
                      <span className={`text-sm font-semibold transition-colors ${!isInternal ? 'text-primary' : 'text-secondary group-hover:text-primary'}`}>Public Reply</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input type="radio" checked={isInternal} onChange={() => setIsInternal(true)} className="text-yellow-500 focus:ring-yellow-500 bg-base border-border w-4 h-4" />
                      <span className={`text-sm font-semibold transition-colors ${isInternal ? 'text-yellow-500' : 'text-secondary group-hover:text-yellow-500'}`}>Internal Note</span>
                    </label>
                  </div>
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={isInternal ? "Write a private internal note for the team..." : "Reply to customer..."}
                  className={
                    `w-full bg-base/50 border rounded-xl text-primary text-[15px] focus-ring placeholder-muted p-4 min-h-[140px] resize-y mb-4 transition-colors ` + 
                    (isInternal ? "border-yellow-500/20 focus-visible:ring-yellow-500/50 focus-visible:border-yellow-500" : "border-border")
                  }
                  required
                />
                <div className="flex justify-between items-center bg-base/30 p-2 rounded-lg -mx-1">
                  <span className="text-[11px] font-medium text-muted uppercase tracking-wider flex items-center gap-1.5 ml-2">
                    <ChatBubbleLeftIcon className="w-4 h-4" /> Markdown formatting supported
                  </span>
                  <Button type="submit" loading={submitting} variant={isInternal ? 'secondary' : 'primary'} className={isInternal ? 'border-yellow-500/30 hover:bg-yellow-500/10 hover:text-yellow-400' : ''}>
                    {isInternal ? 'Add Internal Note' : 'Send Public Reply'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>

        {/* RIGHT SIDEBAR (35%) */}
        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-20">
          
          {/* Properties Card */}
          <Card className="p-6">
            <h3 className="text-[11px] font-bold text-muted uppercase tracking-wider mb-5 border-b border-border/50 pb-2">Properties</h3>
            <div className="space-y-5">
              <div>
                <label className="block text-[11px] font-semibold text-secondary uppercase tracking-wider mb-1.5">Status</label>
                <Select value={ticket.status} onChange={(e) => handleUpdate({ status: e.target.value })}>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="waiting">Waiting</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </Select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-secondary uppercase tracking-wider mb-1.5">Priority</label>
                <Select value={ticket.priority} onChange={(e) => handleUpdate({ priority: e.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
            </div>
          </Card>

          {/* Customer Card */}
          <Card className="p-6">
            <h3 className="text-[11px] font-bold text-muted uppercase tracking-wider mb-5 border-b border-border/50 pb-2">Customer Details</h3>
            <div className="flex items-center gap-4 mb-6 bg-base/30 p-3 rounded-xl border border-border/50">
              <Avatar name={ticket.customer?.name} size="lg" />
              <div className="min-w-0">
                <p className="font-bold text-primary text-base truncate">{ticket.customer?.name}</p>
                <p className="text-[13px] text-accent flex items-center gap-1.5 mt-1 truncate">
                  <BuildingOfficeIcon className="w-4 h-4 text-secondary flex-shrink-0" /> {ticket.customer?.company || 'No Company'}
                </p>
              </div>
            </div>
            <div className="space-y-4 text-sm bg-base/30 p-4 rounded-xl border border-border/50">
              <div className="flex flex-col gap-1 text-secondary pb-3 border-b border-border/50">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Email Address</span>
                <div className="flex items-center gap-2">
                  <EnvelopeIcon className="w-4 h-4 flex-shrink-0" />
                  <a href={`mailto:${ticket.customer?.email}`} className="text-primary font-medium hover:text-accent truncate">{ticket.customer?.email}</a>
                </div>
              </div>
              <div className="flex flex-col gap-1 text-secondary">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Phone Number</span>
                <div className="flex items-center gap-2">
                  <PhoneIcon className="w-4 h-4 flex-shrink-0" />
                  <span className="text-primary font-medium">{ticket.customer?.phone || 'Not provided'}</span>
                </div>
              </div>
            </div>
            <Button variant="secondary" className="w-full mt-6 justify-center" onClick={() => navigate(`/app/customers/${ticket.customer?._id}`)}>
              View Full Profile
            </Button>
          </Card>

          {/* Assignment Card */}
          <Card className="p-6">
            <h3 className="text-[11px] font-bold text-muted uppercase tracking-wider mb-5 border-b border-border/50 pb-2">Assignment</h3>
            <div className="flex justify-between items-center p-3 bg-base/30 rounded-xl border border-border/50 mb-5">
              {ticket.assignedTo ? (
                <div className="flex items-center gap-3">
                  <Avatar name={ticket.assignedTo.name} size="md" />
                  <div>
                    <p className="font-bold text-primary text-sm">{ticket.assignedTo.name}</p>
                    <p className="text-[11px] font-medium text-muted uppercase tracking-wider mt-0.5">{ticket.assignedTo.role}</p>
                  </div>
                </div>
              ) : (
                <span className="text-sm font-medium text-secondary flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-base flex items-center justify-center border border-dashed border-muted text-muted shadow-inner">?</div>
                  Unassigned
                </span>
              )}
            </div>
            {user?.role === 'admin' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-secondary uppercase tracking-wider">Reassign Agent</label>
                <Select 
                  value={ticket.assignedTo?._id || ''} 
                  onChange={(e) => handleUpdate({ assignedTo: e.target.value })}
                  icon={UserPlusIcon}
                >
                  <option value="">Unassigned</option>
                  {users.map(u => <option key={u._id} value={u._id}>{u.name}</option>)}
                </Select>
              </div>
            )}
          </Card>

          {/* Timeline Meta */}
          <Card className="p-6">
            <h3 className="text-[11px] font-bold text-muted uppercase tracking-wider mb-5 border-b border-border/50 pb-2">Ticket Timeline</h3>
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 bg-base p-1.5 rounded-full border border-border/50"><ClockIcon className="w-4 h-4 text-secondary" /></div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">Created</p>
                  <p className="text-sm text-primary font-medium mt-0.5">{new Date(ticket.createdAt).toLocaleString()}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 relative before:absolute before:inset-0 before:left-[17px] before:-top-6 before:h-8 before:w-[1px] before:bg-border/50">
                <div className="mt-0.5 bg-base p-1.5 rounded-full border border-border/50 relative z-10"><ClockIcon className="w-4 h-4 text-secondary" /></div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">Last Updated</p>
                  <p className="text-sm text-primary font-medium mt-0.5">{new Date(ticket.updatedAt).toLocaleString()}</p>
                </div>
              </div>
              {ticket.resolvedAt && (
                <div className="flex items-start gap-3 relative before:absolute before:inset-0 before:left-[17px] before:-top-6 before:h-8 before:w-[1px] before:bg-border/50">
                  <div className="mt-0.5 bg-success/10 p-1.5 rounded-full border border-success/30 relative z-10"><CheckIcon className="w-4 h-4 text-success" /></div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-success">Resolved</p>
                    <p className="text-sm text-primary font-medium mt-0.5">{new Date(ticket.resolvedAt).toLocaleString()}</p>
                  </div>
                </div>
              )}
            </div>
          </Card>

        </div>
      </div>
    </div>
  )
}
