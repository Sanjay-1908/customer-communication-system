import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { 
  Card, Avatar, Button, Input, Drawer, EmptyState, Skeleton, Badge, PageHeader 
} from '../components/ui'
import toast from 'react-hot-toast'
import { 
  MagnifyingGlassIcon, FunnelIcon, PlusIcon, 
  Squares2X2Icon, ListBulletIcon, EnvelopeIcon, PhoneIcon,
  PencilSquareIcon, ChatBubbleLeftIcon, BuildingOfficeIcon, XMarkIcon, UserIcon
} from '@heroicons/react/24/outline'

const cx = (...classes) => classes.filter(Boolean).join(' ')

export default function Customers() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('grid')
  const [search, setSearch] = useState('')
  const [showDrawer, setShowDrawer] = useState(false)
  
  // Drawer state
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', tags: [], notes: '', status: 'active' })
  const [tagInput, setTagInput] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchCustomers = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/customers')
      setCustomers(data.customers || [])
    } catch (err) {
      toast.error('Failed to load customers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchCustomers() }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/customers', form)
      toast.success('Customer added successfully')
      setShowDrawer(false)
      fetchCustomers()
      setForm({ name: '', email: '', phone: '', company: '', tags: [], notes: '', status: 'active' })
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save customer')
    } finally {
      setSaving(false)
    }
  }

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault()
      if (!form.tags.includes(tagInput.trim())) {
        setForm(f => ({ ...f, tags: [...f.tags, tagInput.trim()] }))
      }
      setTagInput('')
    }
  }

  const filtered = customers.filter(c => 
    search === '' ||
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.company?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto animate-fade-in pb-12">
      
      {/* HEADER */}
      <PageHeader 
        title={
          <div className="flex items-center gap-3">
            Customers <Badge color="indigo">{customers.length}</Badge>
          </div>
        }
        subtitle="Manage your client directory and CRM profiles."
        action={
          <Button onClick={() => setShowDrawer(true)}>
            <PlusIcon className="w-5 h-5" /> Add Customer
          </Button>
        }
      />

      {/* FILTER & VIEW BAR */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-surface/80 p-3 rounded-2xl border border-border shadow-sm">
        <div className="relative w-full sm:max-w-md flex items-center">
          <MagnifyingGlassIcon className="w-5 h-5 absolute left-3.5 text-secondary" />
          <input 
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search customers by name, email, or company..." 
            className="w-full bg-base border border-border rounded-xl pl-11 pr-4 py-2.5 text-sm text-primary focus-ring placeholder-muted transition-colors shadow-inner"
          />
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto mt-4 sm:mt-0">
          <Button variant="secondary" className="bg-base border-border hidden sm:flex shadow-inner">
            <FunnelIcon className="w-4 h-4" /> Filters
          </Button>
          <div className="flex bg-base rounded-xl border border-border p-1.5 shadow-inner ml-auto sm:ml-0">
            <button 
              onClick={() => setView('grid')}
              className={cx("p-1.5 rounded-lg transition-all border border-transparent", view === 'grid' ? "bg-surface text-accent shadow-sm border-border" : "text-secondary hover:text-primary")}
            >
              <Squares2X2Icon className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setView('table')}
              className={cx("p-1.5 rounded-lg transition-all border border-transparent", view === 'table' ? "bg-surface text-accent shadow-sm border-border" : "text-secondary hover:text-primary")}
            >
              <ListBulletIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CONTENT: GRID VIEW */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1,2,3,4,5,6,7,8].map(i => <Skeleton key={i} variant="card" className="h-[320px]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="py-24">
          <EmptyState 
            icon={BuildingOfficeIcon} 
            title="No customers found" 
            description="We couldn't find any customers matching your current search criteria."
          />
        </Card>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
          {filtered.map(customer => (
            <Card 
              key={customer._id} 
              className="p-6 group hover:-translate-y-1.5 hover:shadow-[0_15px_30px_rgba(0,0,0,0.3)] hover:border-border-active transition-all duration-300 cursor-pointer flex flex-col"
              onClick={() => navigate(`/app/customers/${customer._id}`)}
            >
              {/* Top Row */}
              <div className="flex justify-between items-start mb-5 relative">
                <div className="flex items-center gap-4">
                  <div className="relative flex-shrink-0">
                    <Avatar name={customer.name} size="md" />
                    <span className={cx(
                      "absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-[2.5px] border-surface shadow-sm", 
                      customer.status === 'active' ? 'bg-green-500' : 'bg-gray-500'
                    )} />
                  </div>
                  <div className="min-w-0 pr-10">
                    <h3 className="text-base font-bold text-primary group-hover:text-accent transition-colors truncate">{customer.name}</h3>
                    <p className="text-[11px] uppercase tracking-wider text-muted flex items-center gap-1.5 font-bold mt-1 truncate">
                      <BuildingOfficeIcon className="w-3.5 h-3.5" /> {customer.company || 'Individual'}
                    </p>
                  </div>
                </div>
                {/* Hover Actions */}
                <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-0 translate-y-2 group-hover:translate-y-0 duration-200">
                  <button className="p-1.5 bg-elevated hover:bg-hover hover:border-border-active border border-border/50 rounded-lg text-secondary hover:text-primary transition-all shadow-md focus-ring" onClick={(e) => { e.stopPropagation(); navigate(`/app/chats?cust=${customer._id}`); }}>
                    <ChatBubbleLeftIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-6 mt-auto">
                {customer.tags?.slice(0,3).map(tag => (
                  <span key={tag} className="px-2.5 py-1 text-[9px] font-extrabold tracking-widest uppercase bg-base text-secondary border border-border/50 rounded-lg shadow-inner">
                    {tag}
                  </span>
                ))}
                {customer.tags?.length > 3 && (
                  <span className="px-2.5 py-1 text-[9px] font-extrabold tracking-widest uppercase bg-base text-muted border border-border/50 rounded-lg shadow-inner">+{customer.tags.length - 3}</span>
                )}
                {(!customer.tags || customer.tags.length === 0) && (
                  <span className="px-2.5 py-1 text-[9px] font-bold tracking-widest uppercase text-muted italic border border-transparent">NO TAGS</span>
                )}
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-0 py-5 border-t border-b border-border/50 mb-5 bg-base/30 rounded-xl my-2">
                <div className="flex flex-col items-center">
                  <span className="text-xl font-bold text-primary">{customer.totalTickets || 0}</span>
                  <span className="text-[9px] font-bold text-secondary uppercase tracking-widest mt-1.5">Tickets</span>
                </div>
                <div className="flex flex-col items-center border-x border-border/50">
                  <span className="text-xl font-bold text-success">{customer.resolvedTickets || 0}</span>
                  <span className="text-[9px] font-bold text-secondary uppercase tracking-widest mt-1.5">Resolved</span>
                </div>
                <div className="flex flex-col items-center px-1">
                  <span className="text-[14px] font-bold text-primary mt-1 min-h-[22px] flex items-center justify-center whitespace-nowrap">
                    {customer.lastContact ? new Date(customer.lastContact).toLocaleDateString(undefined, {month:'short', day:'numeric'}) : 'Never'}
                  </span>
                  <span className="text-[9px] font-bold text-secondary uppercase tracking-widest mt-1">Contacted</span>
                </div>
              </div>

              {/* Contact Info Footer */}
              <div className="space-y-2 mt-2 bg-surface p-3 rounded-lg border border-border/50">
                <div className="flex items-center gap-3 text-[13px] group/contact">
                  <EnvelopeIcon className="w-4 h-4 flex-shrink-0 text-muted group-hover/contact:text-accent transition-colors" />
                  <span className="text-secondary group-hover/contact:text-primary transition-colors truncate font-medium">{customer.email}</span>
                </div>
                <div className="flex items-center gap-3 text-[13px] group/contact">
                  <PhoneIcon className="w-4 h-4 flex-shrink-0 text-muted group-hover/contact:text-accent transition-colors" />
                  <span className="text-secondary group-hover/contact:text-primary transition-colors truncate font-medium">{customer.phone || '—'}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-surface border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Tags</th>
                  <th className="px-6 py-4">Tickets</th>
                  <th className="px-6 py-4 text-right">Last Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filtered.map(customer => (
                  <tr key={customer._id} onClick={() => navigate(`/app/customers/${customer._id}`)} className="hover:bg-hover group cursor-pointer transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <Avatar name={customer.name} size="md" />
                        <div>
                          <p className="font-bold text-primary">{customer.name}</p>
                          <p className="text-[11px] font-medium text-muted uppercase tracking-wider mt-0.5">{customer.company || 'Individual'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-primary font-medium">{customer.email}</p>
                      <p className="text-[12px] text-secondary mt-0.5">{customer.phone || '—'}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 flex-wrap max-w-[200px]">
                        {customer.tags?.slice(0,2).map(tag => (
                          <span key={tag} className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest leading-normal bg-elevated text-secondary rounded border border-border/50">{tag}</span>
                        ))}
                        {customer.tags?.length > 2 && <span className="text-xs font-bold text-muted ml-1">+{customer.tags.length - 2}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-primary font-bold">{customer.totalTickets || 0}</td>
                    <td className="px-6 py-4 text-right text-secondary text-xs font-medium">
                      {customer.lastContact ? new Date(customer.lastContact).toLocaleDateString() : 'Never'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ADD DRAWER */}
      <Drawer
        open={showDrawer}
        onClose={() => setShowDrawer(false)}
        title="Add New Customer"
        footer={<>
          <Button variant="ghost" onClick={() => setShowDrawer(false)}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>Save Customer</Button>
        </>}
      >
        <form className="space-y-8 pb-8" onSubmit={handleSave}>
          
          {/* Avatar Upload (Visual) */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-bold text-muted uppercase tracking-wider border-b border-border/50 pb-2">Profile Image</h3>
            <div className="flex items-center gap-6 p-4 rounded-xl border border-dashed border-border bg-base/50 hover:bg-base hover:border-border-active transition-all cursor-pointer group">
              <Avatar name={form.name || '?'} size="xl" />
              <div>
                <p className="text-sm font-bold text-primary group-hover:text-accent transition-colors">Upload new picture</p>
                <p className="text-xs text-muted mt-1 leading-relaxed">Accepts JPG, PNG up to 5MB. Initials are generated automatically from the name.</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[10px] font-bold text-muted uppercase tracking-wider border-b border-border/50 pb-2">Contact Info</h3>
            <Input label="Full Name" required icon={UserIcon} value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Jane Smith" />
            <Input label="Email Address" type="email" required icon={EnvelopeIcon} value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="jane@example.com" />
            <Input label="Phone Number" icon={PhoneIcon} value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+1 (555) 000-0000" />
          </div>

          <div className="space-y-4">
            <h3 className="text-[10px] font-bold text-muted uppercase tracking-wider border-b border-border/50 pb-2">Company & Tags</h3>
            <Input label="Company Name" icon={BuildingOfficeIcon} value={form.company} onChange={e => setForm({...form, company: e.target.value})} placeholder="TechStart Inc." />
            
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-secondary">Tags</label>
              <div className="p-2 min-h-[46px] bg-base border border-border rounded-lg flex flex-wrap gap-2 focus-within:ring-2 focus-within:ring-accent focus-within:border-accent transition-all shadow-inner">
                {form.tags.map(tag => (
                  <span key={tag} className="flex items-center gap-1.5 bg-elevated px-2 py-1 rounded text-xs text-primary border border-border font-medium">
                    {tag} <XMarkIcon className="w-3.5 h-3.5 cursor-pointer text-secondary hover:text-danger mix-blend-screen" onClick={() => setForm(f => ({...f, tags: f.tags.filter(t => t !== tag)}))} />
                  </span>
                ))}
                <input 
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="Type a tag and press Enter..."
                  className="flex-1 bg-transparent border-0 outline-none text-sm text-primary min-w-[150px] placeholder-muted"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[10px] font-bold text-muted uppercase tracking-wider border-b border-border/50 pb-2">Notes</h3>
            <textarea 
              className="w-full bg-base border border-border rounded-xl text-[15px] text-primary focus-ring placeholder-muted p-4 min-h-[140px] resize-y shadow-inner"
              value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}
              placeholder="Background context, VIP status details, support history..."
            />
          </div>

        </form>
      </Drawer>
    </div>
  )
}
