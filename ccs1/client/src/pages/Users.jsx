import { useState, useEffect } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Card, Avatar, Button, Input, Modal, Badge, Skeleton, PageHeader } from '../components/ui'
import toast from 'react-hot-toast'
import { 
  PlusIcon, EnvelopeIcon, EllipsisHorizontalIcon
} from '@heroicons/react/24/outline'

const cx = (...classes) => classes.filter(Boolean).join(' ')

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showInvite, setShowInvite] = useState(false)
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'agent' })
  const [inviting, setInviting] = useState(false)
  const [openDropdown, setOpenDropdown] = useState(null)
  const { user: currentUser } = useAuth()

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/users')
      setUsers(data.users || [])
    } catch {
      toast.error('Failed to load team members')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUsers() }, [])

  const handleInvite = async (e) => {
    e.preventDefault()
    setInviting(true)
    try {
      await api.post('/users/invite', inviteForm)
      toast.success(`Invite dispatched securely to ${inviteForm.email}`)
      setShowInvite(false)
      setInviteForm({ email: '', role: 'agent' })
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send invite')
    } finally {
      setInviting(false)
    }
  }

  const roleColors = {
    admin: 'bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-[0_0_10px_rgba(168,85,247,0.1)]',
    agent: 'bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-[0_0_10px_rgba(59,130,246,0.1)]',
    viewer: 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
  }

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/users/${userId}`, { role: newRole })
      toast.success('Role updated successfully')
      setUsers(users.map(u => u._id === userId ? { ...u, role: newRole } : u))
      setOpenDropdown(null)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update role')
    }
  }

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this user? They will no longer have access.')) return
    try {
      await api.delete(`/users/${userId}`)
      toast.success('User removed successfully')
      setUsers(users.filter(u => u._id !== userId))
      setOpenDropdown(null)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to remove user')
    }
  }

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 animate-fade-in pb-12 w-full">
      <PageHeader 
        title={
          <div className="flex items-center gap-3">
            Team Members <Badge color="indigo" className="font-extrabold">{users.length}</Badge>
          </div>
        }
        subtitle="Manage access levels and invite new teammates to your organization."
        action={
          <Button onClick={() => setShowInvite(true)} className="shadow-glow px-6 font-bold">
            <PlusIcon className="w-5 h-5 -ml-1" /> Invite User
          </Button>
        }
      />

      <Card className="overflow-hidden shadow-2xl border-border/50">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-surface/80 border-b border-border text-[11px] font-extrabold uppercase tracking-widest text-muted backdrop-blur-sm">
              <tr>
                <th className="px-6 py-5 uppercase tracking-widest text-muted">User Account</th>
                <th className="px-6 py-5 uppercase tracking-widest text-muted">Assigned Role</th>
                <th className="px-6 py-5 uppercase tracking-widest text-muted">Feedback</th>
                <th className="px-6 py-5 uppercase tracking-widest text-muted">Status</th>
                <th className="px-6 py-5 text-right uppercase tracking-widest text-muted">Added On</th>
                <th className="px-6 py-5 text-center uppercase tracking-widest text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 bg-base/50">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-16 w-full rounded-xl" /></td></tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-20 text-center text-secondary font-medium">No users found in this organization.</td>
                </tr>
              ) : (
                users.map(u => (
                  <tr key={u._id} className="hover:bg-surface/50 transition-colors group cursor-default">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-5">
                        <div className="p-1 rounded-full bg-base border border-border shadow-sm">
                          <Avatar name={u.name} size="md" />
                        </div>
                        <div>
                          <p className="font-extrabold text-primary text-[15px] group-hover:text-accent transition-colors tracking-tight">{u.name}</p>
                          <p className="text-[13px] font-medium text-secondary mt-0.5">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className={cx("px-3 py-1.5 text-[10px] font-extrabold tracking-widest uppercase rounded-lg", roleColors[u.role] || roleColors.viewer)}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-yellow-500">{(u.averageRating || 0).toFixed(1)}</span>
                        <span className="text-yellow-400 text-xs">★</span>
                        <span className="text-[11px] text-muted font-medium ml-1">({u.totalRatings || 0} reviews)</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-glow" />
                        <span className="text-secondary font-semibold text-[13px]">Active</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right text-secondary font-semibold text-[13px]">
                      {new Date(u.createdAt).toLocaleDateString([], {month:'short', day:'numeric', year:'numeric'})}
                    </td>
                    <td className="px-6 py-5 text-center relative">
                      <button 
                        onClick={() => setOpenDropdown(openDropdown === u._id ? null : u._id)}
                        className="p-2 text-secondary hover:text-primary hover:bg-elevated rounded-xl transition-colors focus-ring border border-transparent hover:border-border/50"
                      >
                        <EllipsisHorizontalIcon className="w-5 h-5" />
                      </button>
                      
                      {openDropdown === u._id && currentUser?.role === 'admin' && currentUser?._id !== u._id && (
                        <div className="absolute right-10 top-10 mt-2 w-40 bg-surface border border-border rounded-xl shadow-xl z-50 overflow-hidden text-left py-1 animate-fade-in">
                          <div className="px-3 py-2 text-[10px] font-bold text-muted uppercase tracking-wider border-b border-border/50 mb-1">Change Role</div>
                          {['agent', 'viewer'].map(role => (
                            <button
                              key={role}
                              onClick={() => handleRoleChange(u._id, role)}
                              disabled={u.role === role}
                              className={cx(
                                "w-full text-left px-4 py-2 text-sm transition-colors",
                                u.role === role ? "text-accent font-bold bg-accent/5" : "text-secondary hover:bg-hover hover:text-primary"
                              )}
                            >
                              <span className="capitalize">{role}</span>
                            </button>
                          ))}
                          <div className="border-t border-border/50 mt-1 mb-1"></div>
                          <button
                            onClick={() => handleDeleteUser(u._id)}
                            className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 font-bold transition-colors"
                          >
                            Remove User
                          </button>
                        </div>
                      )}
                      
                      {/* Overlay to close dropdown */}
                      {openDropdown === u._id && (
                        <div className="fixed inset-0 z-40" onClick={() => setOpenDropdown(null)} />
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={showInvite} onClose={() => setShowInvite(false)} title="Invite Team Member">
        <form onSubmit={handleInvite} className="space-y-8 pt-4">
          <Input 
            label="Email Address" 
            type="email" 
            required 
            icon={EnvelopeIcon}
            value={inviteForm.email} 
            onChange={e => setInviteForm({...inviteForm, email: e.target.value})} 
            placeholder="colleague@company.com" 
          />
          
          <div className="space-y-4">
            <label className="text-[11px] font-bold text-primary uppercase tracking-wider">Assign Role</label>
            <div className="grid gap-3">
              {[
                { id: 'admin', title: 'Administrator', desc: 'Full access to all settings, users, and billing.' },
                { id: 'agent', title: 'Support Agent', desc: 'Can reply to tickets, chats, and view CRM profiles.' },
                { id: 'viewer', title: 'Report Viewer', desc: 'Read-only access to basic reporting and metrics.' }
              ].map(r => (
                <label key={r.id} className={cx(
                  "p-5 border rounded-2xl cursor-pointer transition-all flex items-start gap-5",
                  inviteForm.role === r.id ? "bg-accent/10 border-accent/70 shadow-[0_0_20px_rgba(99,102,241,0.15)]" : "bg-base border-border hover:border-primary/50"
                )}>
                  <div className="mt-1">
                    <input type="radio" checked={inviteForm.role === r.id} onChange={() => setInviteForm({...inviteForm, role: r.id})} className="text-accent focus:ring-accent bg-base border-border w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-[15px] font-extrabold text-primary capitalize tracking-tight">{r.title}</h4>
                    <p className="text-[13px] text-secondary mt-1.5 leading-relaxed font-medium">{r.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-border/50">
            <Button variant="ghost" type="button" onClick={() => setShowInvite(false)} className="px-6 font-semibold">Cancel</Button>
            <Button type="submit" loading={inviting} className="shadow-glow px-8 font-bold">Send Invite</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
