import { useState, useEffect } from 'react'
import api from '../services/api'
import { Card, Avatar, Button, Input, Skeleton, EmptyState, Badge } from '../components/ui'
import toast from 'react-hot-toast'
import { 
  InboxIcon, PaperAirplaneIcon, DocumentIcon, ExclamationCircleIcon,
  ArrowUturnLeftIcon, EnvelopeIcon, ArrowRightIcon, ArrowLeftIcon
} from '@heroicons/react/24/outline'
import { PencilSquareIcon } from '@heroicons/react/24/solid'

const cx = (...classes) => classes.filter(Boolean).join(' ')

export default function Emails() {
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeFolder, setActiveFolder] = useState('inbox')
  const [activeEmail, setActiveEmail] = useState(null)
  const [composeMode, setComposeMode] = useState(false)
  const [search, setSearch] = useState('')
  
  // Compose States
  const [to, setTo] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  const fetchEmails = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/emails')
      setEmails(data.emails || [])
    } catch {
      toast.error('Failed to fetch emails')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchEmails() }, [])

  const FOLDERS = [
    { id: 'inbox', label: 'Inbox', icon: InboxIcon, count: emails.filter(e => e.folder === 'inbox' && e.unread).length },
    { id: 'sent', label: 'Sent', icon: PaperAirplaneIcon },
    { id: 'drafts', label: 'Drafts', icon: DocumentIcon, count: 2 },
    { id: 'failed', label: 'Failed', icon: ExclamationCircleIcon },
  ]

  const filteredEmails = emails.filter(e => 
    (e.status === activeFolder || (activeFolder === 'inbox' && e.status !== 'draft')) && 
    ((e.subject || '').toLowerCase().includes(search.toLowerCase()) || 
     (e.from || '').toLowerCase().includes(search.toLowerCase()) ||
     (e.to || '').toLowerCase().includes(search.toLowerCase()))
  )

  const handleSend = async (e) => {
    e.preventDefault()
    setSending(true)
    try {
      await api.post('/emails/send', { to, subject, body })
      toast.success('Email sent successfully')
      setComposeMode(false)
      setTo('')
      setSubject('')
      setBody('')
      fetchEmails()
    } catch (err) {
      toast.error('Failed to send email: ' + (err.response?.data?.error || err.message))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-56px)] -m-4 sm:-m-6 lg:-m-8 bg-base overflow-hidden border-t border-border relative">
      
      {/* PANEL 1: FOLDERS (200px) */}
      <div className="hidden lg:flex w-[80px] lg:w-[220px] xl:w-[260px] flex-shrink-0 flex-col border-r border-border bg-base/80 z-20 backdrop-blur-md transition-all duration-300 relative">
        <div className="p-4 lg:p-6 border-b border-border/50 h-[76px] flex items-center justify-center lg:justify-between bg-surface/30">
          <h2 className="text-[11px] font-extrabold text-primary uppercase tracking-[0.2em] hidden lg:block">Mailbox</h2>
          <Button size="sm" className="hidden lg:flex px-5 shadow-[0_0_15px_rgba(99,102,241,0.2)] rounded-xl" onClick={() => {setComposeMode(true); setActiveEmail(null)}}>
            <PencilSquareIcon className="w-4 h-4 mr-2" /> Compose
          </Button>
        </div>
        
        <div className="flex-1 overflow-y-auto py-6 px-2 lg:px-4 space-y-2">
          {FOLDERS.map(f => (
            <button
              key={f.id}
              onClick={() => { setActiveFolder(f.id); setActiveEmail(null); setComposeMode(false); }}
              className={cx(
                "w-full flex items-center lg:justify-between p-3 lg:px-4 lg:py-3 rounded-xl transition-all duration-200 group border border-transparent",
                activeFolder === f.id 
                  ? "bg-accent/10 text-accent border-accent/20 shadow-sm font-semibold" 
                  : "text-secondary hover:bg-hover hover:text-primary font-medium"
              )}
            >
              <div className="flex items-center justify-center lg:justify-start w-full lg:w-auto gap-3.5">
                <f.icon className={cx("w-5 h-5 transition-colors", activeFolder === f.id ? "text-accent" : "text-muted group-hover:text-primary")} />
                <span className="hidden lg:block text-[14px] tracking-wide">{f.label}</span>
              </div>
              {f.count > 0 && (
                <span className={cx(
                  "hidden lg:flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] font-bold rounded-md transition-colors border",
                  activeFolder === f.id ? "bg-accent text-white shadow-glow border-accent" : "bg-elevated text-muted border-border/50"
                )}>
                  {f.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* PANEL 2: EMAIL LIST (380px) */}
      <div className={cx(
        "w-full lg:w-[380px] xl:w-[420px] flex-shrink-0 flex flex-col border-r border-border bg-base/50 z-10 transition-transform duration-300 absolute lg:static h-full inset-y-0 left-0",
        composeMode || activeEmail ? "-translate-x-full lg:translate-x-0 hidden lg:flex" : "translate-x-0"
      )}>
        <div className="p-4 border-b border-border/50 h-[76px] flex items-center justify-between bg-surface/30 px-5 gap-3">
          <button className="lg:hidden p-2 bg-accent text-white rounded-xl shadow-glow focus-ring" onClick={() => {setComposeMode(true); setActiveEmail(null)}}>
            <PencilSquareIcon className="w-5 h-5" />
          </button>
          <div className="flex-1 relative">
            <Input 
              icon={EnvelopeIcon}
              placeholder={`Search ${activeFolder}...`} 
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full bg-base/50 focus-within:bg-base rounded-xl"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto w-full scroolbar-hide">
          {loading ? (
            <div className="p-5 space-y-4">
              {[1,2,3,4].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}
            </div>
          ) : filteredEmails.length === 0 ? (
            <div className="p-12 text-center text-secondary text-sm flex flex-col items-center">
              <InboxIcon className="w-16 h-16 text-muted/50 mb-4" />
              <p className="font-semibold text-muted text-base">No emails in {activeFolder}</p>
            </div>
          ) : (
            <div className="divide-y divide-border/30 px-3 py-3 space-y-1.5">
              {filteredEmails.map(email => {
                const isActive = activeEmail?._id === email._id
                return (
                  <div
                    key={email._id}
                    onClick={() => {setActiveEmail(email); setComposeMode(false)}}
                    className={cx(
                      "p-4 cursor-pointer transition-all rounded-2xl relative group w-full text-left border",
                      isActive ? "bg-accent/5 border-accent shadow-[0_4px_20px_rgba(99,102,241,0.08)]" : "border-transparent hover:bg-surface hover:border-border/50",
                      !email.isRead ? "bg-surface/50" : ""
                    )}
                  >
                    {!email.isRead && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-accent rounded-r-full shadow-glow" />}
                    <div className="flex items-start gap-4">
                      <div className="relative flex-shrink-0 mt-1">
                        <Avatar name={email.direction === 'inbound' ? email.from : email.to} size="md" />
                        <div className="absolute -bottom-1.5 -right-1.5 w-5 h-5 bg-base rounded-full border-[1.5px] border-border flex items-center justify-center p-0.5 shadow-sm">
                          {email.direction === 'inbound' ? <ArrowLeftIcon className="w-3 h-3 text-info" /> : <ArrowRightIcon className="w-3 h-3 text-success" />}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex justify-between items-start mb-1">
                          <p className={cx("text-[15px] truncate pr-2 transition-colors tracking-tight", isActive ? "text-accent font-extrabold" : !email.isRead ? "font-extrabold text-primary" : "font-semibold text-secondary")}>
                            {email.direction === 'inbound' ? email.from : email.to}
                          </p>
                          <span className={cx("text-[10px] uppercase font-bold tracking-widest whitespace-nowrap pt-0.5", !email.isRead ? "text-accent" : "text-muted")}>
                            {new Date(email.createdAt).toLocaleTimeString([],{timeStyle:'short'})}
                          </span>
                        </div>
                        <p className={cx("text-[13px] truncate mb-2 transition-colors", !email.isRead ? "text-primary font-bold" : "text-secondary font-semibold")}>{email.subject}</p>
                        <p className="text-[12px] text-muted truncate leading-relaxed font-medium">{email.body?.substring(0, 60)}...</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* PANEL 3: READER / COMPOSE (flex-1) */}
      <div className={cx(
        "flex-1 flex flex-col bg-base relative z-0 w-full lg:w-auto h-full",
        !composeMode && !activeEmail ? "hidden lg:flex" : "flex"
      )}>
        
        {(!composeMode && !activeEmail) && (
          <EmptyState 
            icon={EnvelopeIcon}
            title="Inbox Zero"
            description="Select an email to read, or compose a new message."
            action={<Button onClick={() => setComposeMode(true)}>Compose New</Button>}
          />
        )}

        {composeMode && (
          <div className="flex flex-col h-full animate-fade-in bg-surface/30">
            <div className="p-4 sm:p-7 border-b border-border bg-base/50 flex items-center gap-4">
              <button className="lg:hidden p-2 bg-base border border-border text-secondary hover:text-primary hover:border-accent rounded-xl focus-ring shadow-sm" onClick={() => setComposeMode(false)}>
                <ArrowLeftIcon className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold text-primary tracking-tight">New Message</h2>
            </div>
            <form onSubmit={handleSend} className="flex-1 flex flex-col p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto relative">
              <div className="space-y-0 bg-base rounded-2xl border border-border shadow-sm overflow-hidden">
                <div className="flex items-center relative border-b border-border/50 px-6 py-4 focus-within:bg-surface/50 transition-colors">
                  <span className="w-20 text-[11px] font-bold text-muted uppercase tracking-widest">To:</span>
                  <input type="email" required value={to} onChange={e => setTo(e.target.value)} placeholder="customer@example.com" className="flex-1 bg-transparent border-none focus:ring-0 text-[15px] font-semibold text-primary px-0 placeholder-muted/50" />
                </div>
                <div className="flex items-center relative px-6 py-4 focus-within:bg-surface/50 transition-colors">
                  <span className="w-20 text-[11px] font-bold text-muted uppercase tracking-widest">Subject:</span>
                  <input type="text" required value={subject} onChange={e => setSubject(e.target.value)} placeholder="What is this regarding?" className="flex-1 bg-transparent border-none focus:ring-0 text-[15px] font-semibold text-primary px-0 placeholder-muted/50" />
                </div>
              </div>
              
              <div className="flex-1 min-h-[300px] relative rounded-[1rem] border border-border/50 bg-base/50 shadow-inner group focus-within:border-accent focus-within:ring-1 focus-within:ring-accent transition-all">
                <textarea 
                  required
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  className="absolute inset-0 w-full h-full bg-transparent border-none p-6 text-[15px] text-primary focus:ring-0 resize-none leading-relaxed placeholder-muted/50 font-medium"
                  placeholder="Write your email here..."
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-0 sticky bottom-0 bg-surface/30 backdrop-blur-md p-4 rounded-[1rem] border border-border/50">
                <Button variant="ghost" type="button" onClick={() => setComposeMode(false)} className="w-full sm:w-auto">Discard Draft</Button>
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                  <Button variant="secondary" type="button" className="shadow-sm w-full sm:w-auto px-6 border-border">Save Draft</Button>
                  <Button type="submit" disabled={sending} loading={sending} className="shadow-glow px-8 w-full sm:w-auto font-bold"><PaperAirplaneIcon className="w-4 h-4 mr-2" /> Send Message</Button>
                </div>
              </div>
            </form>
          </div>
        )}

        {activeEmail && !composeMode && (
          <div className="flex flex-col h-full animate-fade-in relative">
            <div className="p-4 sm:p-6 lg:p-7 border-b border-border bg-base/80 backdrop-blur-xl flex items-center gap-4 sticky top-0 z-20 shadow-sm border-t-2 border-t-accent">
              <button className="lg:hidden p-2 bg-base border border-border text-secondary hover:text-primary hover:border-accent rounded-xl focus-ring shadow-sm" onClick={() => setActiveEmail(null)}>
                <ArrowLeftIcon className="w-5 h-5" />
              </button>
              <div className="flex flex-col flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1.5">
                  <span className="text-[10px] font-extrabold text-muted uppercase tracking-widest bg-elevated px-2 py-0.5 rounded-md border border-border">{activeFolder}</span>
                </div>
                <h2 className="text-xl lg:text-[26px] font-extrabold text-primary tracking-tight leading-tight truncate pr-4">{activeEmail.subject}</h2>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto bg-gradient-to-b from-base to-surface/30">
              <div className="max-w-4xl mx-auto p-4 sm:p-8 lg:p-10">
                
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 p-6 bg-surface/80 rounded-2xl border border-border shadow-sm gap-6 sm:gap-4 backdrop-blur-md">
                  <div className="flex items-center gap-5">
                    <Avatar name={activeEmail.direction === 'inbound' ? activeEmail.from : activeEmail.to} size="lg" />
                    <div>
                      <p className="font-bold text-primary text-[15px]">{activeEmail.direction === 'inbound' ? activeEmail.from : 'You'}</p>
                      <p className="text-[12px] text-secondary mt-1 flex flex-wrap gap-1.5 font-medium">
                        to {activeEmail.direction === 'inbound' ? <span className="bg-elevated px-1.5 rounded border border-border">You</span> : <span className="text-accent font-semibold bg-accent/10 px-1.5 rounded border border-accent/20">{activeEmail.to}</span>}
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right flex sm:flex-col items-center sm:items-end justify-between sm:justify-end gap-3 w-full sm:w-auto">
                    <span className="text-[11px] font-bold text-muted tracking-wider uppercase">
                      {new Date(activeEmail.createdAt).toLocaleString([], {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'})}
                    </span>
                    <Button variant="secondary" size="sm" onClick={() => setComposeMode(true)} className="h-9 px-4 border-border shadow-sm font-semibold">
                      <ArrowUturnLeftIcon className="w-4 h-4 mr-2 text-secondary" /> Reply
                    </Button>
                  </div>
                </div>

                {/* Body Text */}
                <div className="p-8 bg-transparent">
                  <div className="prose prose-invert prose-p:text-primary/90 prose-p:leading-relaxed max-w-none text-[15px] whitespace-pre-wrap font-medium" dangerouslySetInnerHTML={{ __html: activeEmail.htmlBody || activeEmail.body }}>
                  </div>
                </div>
                
                {/* Quick Reply Trigger */}
                <div className="mt-12 mb-8 relative group max-w-2xl">
                  <button onClick={() => setComposeMode(true)} className="w-full flex items-center gap-4 p-5 sm:p-6 bg-surface/50 border-2 border-border border-dashed rounded-2xl text-secondary hover:text-primary hover:border-accent transition-all duration-300 hover:bg-accent/5 focus-ring">
                    <Avatar name="You" size="md" />
                    <span className="text-[15px] font-semibold">Click here to Reply or Forward...</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
