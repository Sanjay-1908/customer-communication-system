import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { Card, Button, Input, Avatar, Badge } from '../components/ui'
import { LockClosedIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function Profile() {
  const { user } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  
  const [profileForm, setProfileForm] = useState({ name: '', department: '', email: '', phone: '', company: '', avatar: '' })
  const [updatingProfile, setUpdatingProfile] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [customerFeedback, setCustomerFeedback] = useState([])
  const [loadingFeedback, setLoadingFeedback] = useState(false)

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', department: user.department || '', email: user.email || '', phone: user.phone || '', company: user.company || '', avatar: user.avatar || '' })
      
      if (user.role === 'customer') {
        fetchCustomerFeedback()
      }
    }
  }, [user])

  const fetchCustomerFeedback = async () => {
    setLoadingFeedback(true)
    try {
      const { data } = await api.get('/chats')
      setCustomerFeedback(data.chats.filter(c => c.feedback))
    } catch (err) {
      console.error('Failed to load feedback history')
    } finally {
      setLoadingFeedback(false)
    }
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const formData = new FormData()
    formData.append('avatar', file)
    
    setUploadingAvatar(true)
    try {
      const { data } = await api.post('/upload/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setProfileForm(prev => ({ ...prev, avatar: data.url }))
      await api.put('/auth/me', { ...profileForm, avatar: data.url })
      toast.success('Avatar updated successfully')
      setTimeout(() => window.location.reload(), 1000)
    } catch (err) {
      toast.error('Failed to upload avatar')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    setUpdatingProfile(true)
    try {
      await api.put('/auth/me', profileForm)
      toast.success('Profile updated successfully')
      setTimeout(() => window.location.reload(), 1000)
    } catch (err) {
      toast.error('Failed to update profile')
    } finally {
      setUpdatingProfile(false)
    }
  }

  const handlePasswordUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.put('/auth/password', { currentPassword, newPassword })
      toast.success('Password updated successfully')
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary">Your Profile</h1>
        <p className="text-secondary mt-1">Manage your professional information and security preferences.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        
        {/* Left Col - Identity */}
        <Card className="col-span-1 p-8 text-center bg-surface/50 border-border/50 h-fit">
          <div className="relative w-fit mx-auto mb-4 group cursor-pointer z-10">
            <Avatar name={user?.name} src={user?.avatar} size="xl" className="scale-125 transition-opacity group-hover:opacity-70" />
            <input type="file" accept="image/*" title="Change Avatar" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20 scale-125" onChange={handleAvatarChange} disabled={uploadingAvatar} />
            {uploadingAvatar && <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full z-30 scale-125"><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /></div>}
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity bg-black/40 rounded-full text-white text-[10px] uppercase font-bold scale-125 tracking-wider">Change</div>
          </div>
          <h2 className="text-xl font-bold text-primary">{user?.name}</h2>
          <p className="text-secondary mb-4">{user?.department}</p>
          <Badge color={user?.role === 'admin' ? 'purple' : user?.role === 'customer' ? 'emerald' : 'indigo'} className="px-4 py-1 text-sm shadow-sm">
            {user?.role === 'admin' ? 'Administrator' : user?.role === 'customer' ? 'Customer Account' : 'Support Agent'}
          </Badge>

          {user?.role !== 'customer' && (
            <div className="mt-6 p-4 bg-yellow-50/50 border border-yellow-200/50 rounded-2xl">
              <div className="text-[10px] font-bold text-yellow-700 uppercase tracking-widest mb-1">Performance Rating</div>
              <div className="flex items-center justify-center gap-1 mb-1">
                <span className="text-2xl font-black text-yellow-600">{(user?.averageRating || 0).toFixed(1)}</span>
                <span className="text-yellow-400 text-xl font-bold">★</span>
              </div>
              <p className="text-[11px] font-bold text-yellow-700/60 uppercase tracking-tight">{user?.totalRatings || 0} Total Feedbacks</p>
            </div>
          )}

          <div className="mt-8 pt-8 border-t border-border/50 flex flex-col items-center gap-3">
            <CheckCircleIcon className="w-8 h-8 text-green-500 opacity-80" />
            <p className="text-sm font-medium text-secondary">Account properly verified and secured via internal auth network.</p>
          </div>
        </Card>

        {/* Right Col - Settings */}
        <div className="col-span-2 space-y-8">
          
          {/* Identity Meta */}
          <Card className="p-8">
            <h3 className="text-lg font-bold text-primary mb-6">Contact Information</h3>
            <form onSubmit={handleProfileUpdate} className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Email Address</label>
                <input value={profileForm.email} onChange={e => setProfileForm({...profileForm, email: e.target.value})} className="w-full text-[15px] font-medium text-primary bg-base px-4 py-3 rounded-lg border border-border/50 focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all" />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Display Name</label>
                <input value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} className="w-full text-[15px] font-medium text-primary bg-base px-4 py-3 rounded-lg border border-border/50 focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all" />
              </div>
              
              {user?.role === 'customer' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Company</label>
                    <input value={profileForm.company} onChange={e => setProfileForm({...profileForm, company: e.target.value})} className="w-full text-[15px] font-medium text-primary bg-base px-4 py-3 rounded-lg border border-border/50 focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Phone</label>
                    <input value={profileForm.phone} onChange={e => setProfileForm({...profileForm, phone: e.target.value})} className="w-full text-[15px] font-medium text-primary bg-base px-4 py-3 rounded-lg border border-border/50 focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all" />
                  </div>
                </>
              ) : (
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Department</label>
                    <input value={profileForm.department} onChange={e => setProfileForm({...profileForm, department: e.target.value})} className="w-full text-[15px] font-medium text-primary bg-base px-4 py-3 rounded-lg border border-border/50 focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all" />
                  </div>
              )}
              
              <div className="col-span-2 flex justify-end mt-2 pt-6 border-t border-border/50">
                 <Button type="submit" loading={updatingProfile}>Save Changes</Button>
              </div>
            </form>
          </Card>

          {/* Security */}
          <Card className="p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-rose-500/10 rounded-lg"><LockClosedIcon className="w-5 h-5 text-rose-500" /></div>
              <h3 className="text-lg font-bold text-primary">Security</h3>
            </div>
            
            <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-sm">
              <Input 
                label="Current Password" 
                type="password" 
                required 
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
              />
              <Input 
                label="New Password" 
                type="password" 
                required 
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
              />
              <div className="pt-2">
                <Button type="submit" loading={loading} className="w-full justify-center">Update Password</Button>
              </div>
            </form>
          </Card>

          {/* Customer Feedback History */}
          {user?.role === 'customer' && (
            <Card className="p-8">
              <h3 className="text-lg font-bold text-primary mb-6">My Feedback History</h3>
              {loadingFeedback ? (
                <div className="flex justify-center p-8 font-medium text-secondary">Loading history...</div>
              ) : customerFeedback.length === 0 ? (
                <div className="p-10 text-center bg-base/30 rounded-xl border border-dashed border-border text-muted text-sm font-medium">
                  You haven't submitted any feedback yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {customerFeedback.map(chat => (
                    <div key={chat._id} className="p-5 bg-base/50 rounded-xl border border-border/50 group hover:border-yellow-400/50 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span key={star} className={`text-sm ${chat.feedback.rating >= star ? 'text-yellow-400' : 'text-slate-200'}`}>★</span>
                          ))}
                        </div>
                        <span className="text-[10px] font-bold text-muted uppercase tracking-widest">{new Date(chat.feedback.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm text-secondary italic mb-2">"{chat.feedback.comment || 'No comment.'}"</p>
                      <div className="text-[10px] font-bold text-muted uppercase tracking-tighter">
                        Topic: {chat.subject} · Agent: {chat.assignedAgent?.name || 'Unassigned'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

        </div>
      </div>
    </div>
  )
}
