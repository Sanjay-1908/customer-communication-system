import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

  
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import { Card, Button, Input, Select, StatusBadge, PriorityBadge, Avatar } from '../components/ui'
import { ArrowRightOnRectangleIcon as LogOutIcon, TicketIcon, PlusIcon, ChatBubbleLeftRightIcon, PaperAirplaneIcon, EnvelopeOpenIcon, TrashIcon, PaperClipIcon, FaceSmileIcon, DocumentIcon, XMarkIcon, ArrowLeftIcon, ChatBubbleLeftIcon } from '@heroicons/react/24/outline'
import EmojiPicker from 'emoji-picker-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import Profile from './Profile'

const cx = (...classes) => classes.filter(Boolean).join(' ')

export default function CustomerPortal() {
  const { user, logout } = useAuth()
  const { socket, onlineUsers } = useSocket()
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('tickets') // 'tickets', 'chat', 'profile'
  
  // Tickets State
  const [tickets, setTickets] = useState([])
  const [loadingTickets, setLoadingTickets] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', category: 'general', priority: 'medium' })
  const [submitting, setSubmitting] = useState(false)

  // Feedback State
  const [feedbackRating, setFeedbackRating] = useState(5)
  const [feedbackComment, setFeedbackComment] = useState('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)

  // Ticket Detail State
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [ticketReply, setTicketReply] = useState('')
  const [submittingReply, setSubmittingReply] = useState(false)

  // Chat State
  const [chatLoaded, setChatLoaded] = useState(false)
  const [chats, setChats] = useState([])
  const [activeChat, setActiveChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [attachment, setAttachment] = useState(null)
  
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  // Fetch Tickets
  const fetchTickets = async () => {
    try {
      const { data } = await api.get('/tickets')
      setTickets(data.tickets)
    } catch (err) {
      toast.error('Failed to load tickets')
    } finally {
      setLoadingTickets(false)
    }
  }

  // Fetch or Initialize Chat
  const loadChats = async () => {
    try {
      const { data } = await api.get('/chats')
      setChats(data.chats)
      if (data.chats.length > 0) {
        selectChat(data.chats[0])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setChatLoaded(true)
    }
  }

  const selectChat = async (chat) => {
    setActiveChat(chat)
    try {
      const { data } = await api.get(`/chats/${chat._id}`)
      setMessages(data.chat.messages)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => { 
    fetchTickets()
    loadChats()
  }, [])

  // Socket logic for Chat
  useEffect(() => {
    if (!activeChat || !socket) return
    socket.emit('chat:join', activeChat._id)
    
    const handleNewMessage = (data) => {
      const msg = data.message;
      if (data.chatId === activeChat._id) {
        setMessages(prev => [...prev, msg])
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
      }
      // Update Chat Sidebar Last Message
      setChats(prev => prev.map(c => 
        c._id === data.chatId ? { ...c, lastMessage: msg } : c
      ).sort((a,b) => new Date(b.lastMessage?.createdAt || 0) - new Date(a.lastMessage?.createdAt || 0)))
    }
    
    socket.on('chat:message', handleNewMessage)
    
    const handleChatDeleted = (data) => {
      setChats(prev => prev.filter(c => c._id !== data.chatId))
      if (activeChat && data.chatId === activeChat._id) {
        setActiveChat(null)
        toast('The current chat was deleted by an agent.', { icon: '🗑️' })
      }
    }
    const handleMessageDeleted = (data) => {
      if (activeChat && data.chatId === activeChat._id) {
        setMessages(prev => prev.filter(m => m._id !== data.messageId))
      }
    }
    const handleChatUpdated = (updatedChat) => {
      if (activeChat && updatedChat._id === activeChat._id) {
        setActiveChat(updatedChat)
      }
      setChats(prev => prev.map(c => c._id === updatedChat._id ? updatedChat : c))
    }
    
    socket.on('chat:deleted', handleChatDeleted)
    socket.on('chat:messageDeleted', handleMessageDeleted)
    socket.on('chat:updated', handleChatUpdated)
    
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    
    return () => {
      if (activeChat) socket.emit('chat:leave', activeChat._id)
      socket.off('chat:message', handleNewMessage)
      socket.off('chat:deleted', handleChatDeleted)
      socket.off('chat:messageDeleted', handleMessageDeleted)
      socket.off('chat:updated', handleChatUpdated)
    }
  }, [activeChat, socket])

  // Socket logic for Tickets
  useEffect(() => {
    if (!socket) return

    const handleTicketUpdated = (updatedTicket) => {
      setTickets(prev => prev.map(t => t._id === updatedTicket._id ? updatedTicket : t))
      // Also update selectedTicket if it's the same one
      setSelectedTicket(prev => prev && prev._id === updatedTicket._id ? updatedTicket : prev)
    }
    const handleCommentDeleted = (data) => {
      setSelectedTicket(prev => {
        if (prev && prev._id === data.ticketId) {
          return { ...prev, comments: prev.comments.filter(c => c._id !== data.commentId) }
        }
        return prev
      })
    }
    
    socket.on('ticket:updated', handleTicketUpdated)
    socket.on('ticket:commentDeleted', handleCommentDeleted)

    return () => {
      socket.off('ticket:updated', handleTicketUpdated)
      socket.off('ticket:commentDeleted', handleCommentDeleted)
    }
  }, [socket])

  const handleCreateTicket = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/tickets', form)
      toast.success('Ticket submitted successfully')
      setShowCreate(false)
      setForm({ title: '', description: '', category: 'general', priority: 'medium' })
      fetchTickets()
    } catch (err) {
      toast.error('Failed to submit ticket')
    } finally {
      setSubmitting(false)
    }
  }

  // Fetch full ticket detail (with comments populated)
  const openTicketDetail = async (ticket) => {
    try {
      const { data } = await api.get(`/tickets/${ticket._id}`)
      setSelectedTicket(data.ticket)
    } catch (err) {
      toast.error('Failed to load ticket details')
    }
  }

  // Submit a reply on a ticket
  const handleTicketReply = async (e) => {
    e.preventDefault()
    if (!ticketReply.trim() || !selectedTicket) return
    setSubmittingReply(true)
    try {
      const { data } = await api.post(`/tickets/${selectedTicket._id}/comments`, { content: ticketReply, isInternal: false })
      setSelectedTicket(data.ticket)
      setTicketReply('')
      toast.success('Reply sent')
    } catch (err) {
      toast.error('Failed to send reply')
    } finally {
      setSubmittingReply(false)
    }
  }

  const startNewChat = async () => {
    try {
      setChatLoaded(false)
      const { data } = await api.post('/chats', { subject: 'Live Support Request' })
      setChats(prev => [data.chat, ...prev])
      selectChat(data.chat)
    } catch (err) {
      toast.error('Could not start live chat')
    } finally {
      setChatLoaded(true)
    }
  }

  const handleEmojiClick = (emojiObj) => {
    setNewMessage(prev => prev + emojiObj.emoji)
  }

  const handleAttachmentUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    
    setUploadingFile(true)
    try {
      const { data } = await api.post('/upload/attachment', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setAttachment(data)
    } catch (err) {
      toast.error('Failed to upload attachment')
    } finally {
      setUploadingFile(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleTyping = (e) => {
    setNewMessage(e.target.value)
    if (e.target) {
      e.target.style.height = 'auto'
      e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(e)
    }
  }

  const sendMessage = async (e) => {
    if (e) e.preventDefault()
    if ((!newMessage.trim() && !attachment) || !activeChat) return
    const content = newMessage.trim() || (attachment ? `File Attached: ${attachment.filename}` : '')
    const payload = { content }
    if (attachment) {
      payload.type = attachment.mimetype?.startsWith('image/') ? 'image' : 'file'
      payload.fileUrl = attachment.url
    }
    
    setNewMessage('')
    setAttachment(null)
    setShowEmojiPicker(false)
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    
    try {
      await api.post(`/chats/${activeChat._id}/messages`, payload)
    } catch (err) {
      toast.error('Message failed to send')
    }
  }

  const handleDeleteChat = async () => {
    if (!activeChat) return
    if (!window.confirm('Are you sure you want to delete this live chat history permanently?')) return
    
    try {
      await api.delete(`/chats/${activeChat._id}`)
      toast.success('Chat deleted successfully')
      setChats(prev => prev.filter(c => c._id !== activeChat._id))
      setActiveChat(null)
    } catch (err) {
      toast.error('Failed to delete chat')
    }
  }

  const handleDeleteMessage = async (msgId) => {
    if (!window.confirm('Delete this message?')) return
    try {
      await api.delete(`/chats/${activeChat._id}/messages/${msgId}`)
      toast.success('Message deleted')
    } catch (err) {
      toast.error('Failed to delete message')
    }
  }

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this reply?')) return
    try {
      await api.delete(`/tickets/${selectedTicket._id}/comments/${commentId}`)
      toast.success('Reply deleted')
    } catch (err) {
      toast.error('Failed to delete reply')
    }
  }

  const handleSubmitFeedback = async (e) => {
    e.preventDefault()
    if (!activeChat) return
    setSubmittingFeedback(true)
    try {
      const { data } = await api.post(`/chats/${activeChat._id}/feedback`, {
        rating: feedbackRating,
        comment: feedbackComment
      })
      toast.success('Feedback submitted successfully!')
      setActiveChat(data.chat)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit feedback')
    } finally {
      setSubmittingFeedback(false)
    }
  }



  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative w-full overflow-hidden">
      <header className="bg-white border-b px-8 py-4 flex justify-between items-center shadow-sm z-20">
        <div className="flex items-center gap-4">
          <img src="/logo.png" alt="Connect X Logo" className="w-10 h-10 object-contain rounded-xl shadow-glow bg-white p-0.5" />
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-violet-600 tracking-tight">
            Connect X Portal
          </h1>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-lg gap-1">
          <button 
            onClick={() => setActiveTab('tickets')}
            className={`px-5 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'tickets' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            My Tickets
          </button>
          <button 
            onClick={() => setActiveTab('chat')}
            className={`px-5 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'chat' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Live Chat
          </button>
          <button 
            onClick={() => setActiveTab('profile')}
            className={`px-5 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'profile' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            My Profile
          </button>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-600 hidden md:block">Welcome, {user?.name}</span>
          <Button variant="secondary" onClick={logout} className="gap-2">
             Sign Out
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-8 md:p-12 overflow-y-auto">
        
        {activeTab === 'profile' && (
          <div className="animate-fade-in bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden transform transition-all duration-300">
            <div className="px-6 border-b border-slate-100 bg-slate-50/50">
               <Profile />
            </div>
          </div>
        )}

        {activeTab === 'tickets' && (
          <div className="animate-fade-in">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Your Support Tickets</h2>
                <p className="text-slate-500 mt-2">Create new requests or check in on existing conversations.</p>
              </div>
              <Button onClick={() => setShowCreate(true)} className="gap-2">
                New Ticket
              </Button>
            </div>

            {loadingTickets ? (
              <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>
            ) : tickets.length === 0 ? (
              <Card className="p-12 text-center bg-white shadow-sm border-slate-200">
                <div className="w-16 h-16 mx-auto bg-indigo-50 rounded-full flex items-center justify-center mb-4">
                  <span className="text-2xl">🎫</span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">No Active Tickets</h3>
                <p className="text-slate-500 max-w-md mx-auto mb-6">
                  You currently do not have any open support requests. If you are experiencing an issue, our team is ready to help.
                </p>
                <Button onClick={() => setShowCreate(true)}>Create New Ticket</Button>
              </Card>
            ) : (
              <div className="grid gap-4">
                {tickets.map(ticket => (
                  <Card key={ticket._id} onClick={() => openTicketDetail(ticket)} className="p-6 transition-all hover:shadow-md cursor-pointer border-slate-200 hover:border-indigo-200 group">
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono font-bold text-slate-400 bg-slate-100 group-hover:bg-indigo-50 transition-colors px-2 py-0.5 rounded">{ticket.ticketNumber}</span>
                          <h3 className="text-[15px] font-bold text-slate-800">{ticket.title}</h3>
                        </div>
                        <p className="text-sm text-slate-500 line-clamp-1">{ticket.description}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <StatusBadge status={ticket.status} />
                        <PriorityBadge priority={ticket.priority} />
                      </div>
                    </div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span>Created: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                      {ticket.assignedTo && <span className="text-indigo-500">Agent Assigned</span>}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TICKET DETAIL VIEW */}
        {activeTab === 'tickets' && selectedTicket && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
            <Card className="w-full max-w-3xl max-h-[90vh] shadow-2xl relative flex flex-col overflow-hidden">
              {/* Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white flex-shrink-0">
                <div className="flex items-center gap-4">
                  <button onClick={() => setSelectedTicket(null)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                    <ArrowLeftIcon className="w-5 h-5 text-slate-600" />
                  </button>
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">{selectedTicket.ticketNumber}</span>
                      <h2 className="text-xl font-bold text-slate-800">{selectedTicket.title}</h2>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <StatusBadge status={selectedTicket.status} />
                      <PriorityBadge priority={selectedTicket.priority} />
                      <span className="text-xs text-slate-400">· Created {new Date(selectedTicket.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <button onClick={() => setSelectedTicket(null)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                  <XMarkIcon className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Description */}
                <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <ChatBubbleLeftIcon className="w-4 h-4" /> Description
                  </h3>
                  <p className="text-[15px] text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedTicket.description}</p>
                </div>

                {/* Activity / Comments */}
                {selectedTicket.comments && selectedTicket.comments.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Activity ({selectedTicket.comments.length})</h3>
                    <div className="space-y-4">
                      {selectedTicket.comments.filter(c => !c.isInternal).map((comment, i) => {
                        const isMe = comment.author?._id === user._id || comment.author === user._id
                        return (
                        <div key={i} className={`flex gap-4 ${isMe ? 'flex-row-reverse' : ''}`}>
                          <Avatar name={comment.author?.name || 'Support'} size="sm" />
                          <div className={`flex-1 rounded-xl p-4 shadow-sm group relative ${isMe ? 'bg-indigo-50 border border-indigo-100' : 'bg-white border border-slate-200'}`}>
                            <div className={`flex items-center justify-between mb-2 ${isMe && 'flex-row-reverse'}`}>
                              <span className="text-sm font-bold text-slate-800">{comment.author?.name || 'Support Agent'}</span>
                              <span className="text-[11px] text-slate-400 font-medium">{new Date(comment.createdAt).toLocaleString()}</span>
                            </div>
                            <p className="text-[15px] text-slate-700 whitespace-pre-wrap leading-relaxed">{comment.content}</p>
                            {isMe && (
                              <button onClick={() => handleDeleteComment(comment._id)} className="absolute top-2 right-2 p-1.5 bg-white shadow-sm border border-slate-200 text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {selectedTicket.comments?.filter(c => !c.isInternal).length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-sm text-slate-400">No replies yet. Our team will respond soon.</p>
                  </div>
                )}
              </div>

              {/* Reply Composer */}
              {selectedTicket.status !== 'closed' && (
                <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex-shrink-0">
                  <form onSubmit={handleTicketReply} className="flex gap-3">
                    <textarea
                      value={ticketReply}
                      onChange={(e) => setTicketReply(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 bg-white border border-slate-200 rounded-xl text-[15px] text-slate-800 p-3 min-h-[60px] max-h-[120px] resize-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                      required
                    />
                    <Button type="submit" loading={submittingReply} className="self-end">
                      <PaperAirplaneIcon className="w-4 h-4" /> Reply
                    </Button>
                  </form>
                </div>
              )}
            </Card>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="animate-fade-in flex h-[600px] bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative">
            
            {/* Sidebar History */}
            <div className="w-72 bg-slate-50 border-r border-slate-200 flex flex-col flex-shrink-0 z-10 transition-transform">
              <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-white shadow-sm">
                <h3 className="font-bold text-slate-800">Chat History</h3>
                <button onClick={startNewChat} className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors" title="New Chat">
                  <PlusIcon className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto w-full">
                {chats.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-sm">
                    No active chats. Start a new conversation!
                  </div>
                ) : (
                  chats.map(chat => (
                    <button
                      key={chat._id}
                      onClick={() => selectChat(chat)}
                      className={`w-full p-4 text-left border-b border-slate-100 transition-all ${activeChat?._id === chat._id ? 'bg-indigo-50/50 border-l-4 border-l-indigo-500' : 'hover:bg-slate-100 border-l-4 border-l-transparent'}`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-bold text-[13px] text-slate-800 truncate pr-2">
                          {chat.subject || 'Live Support'}
                        </span>
                        <StatusBadge status={chat.status} />
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {chat.lastMessage?.content || 'Started chat'}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Chat Feed */}
            <div className="flex-1 flex flex-col min-w-0 bg-slate-50/50">
              {!chatLoaded ? (
                <div className="flex-1 flex justify-center items-center"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>
              ) : !activeChat ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                  <div className="w-20 h-20 bg-indigo-100 text-indigo-500 rounded-full flex items-center justify-center mb-6 shadow-inner">
                    <ChatBubbleLeftRightIcon className="w-10 h-10" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-800 mb-2">Need Immediate Help?</h3>
                  <p className="text-slate-500 max-w-md mx-auto mb-8">
                    Connect instantly with one of our support agents. Select an active chat or start a new one to chat right away.
                  </p>
                  <Button onClick={startNewChat} className="px-8 shadow-glow">Start Live Chat</Button>
                </div>
              ) : (
                <>
                  <div className="px-6 py-4 border-b border-border bg-white flex items-center justify-between flex-shrink-0 shadow-sm relative z-10">
                    <div className="flex items-center gap-4">
                      <Avatar name={activeChat.assignedAgent?.name || 'Support Agent'} size="md" />
                      <div>
                        <h3 className="text-[15px] font-bold text-slate-800 flex items-center gap-2">
                          {activeChat.assignedAgent?.name || 'Support Agent'}
                          {activeChat.assignedAgent && (
                            <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md text-slate-500 ml-2">
                              <span className={`w-1.5 h-1.5 rounded-full ${onlineUsers?.includes(activeChat.assignedAgent?._id) ? 'bg-green-500' : 'bg-slate-300'}`} />
                              {onlineUsers?.includes(activeChat.assignedAgent?._id) ? 'Online' : 'Offline'}
                            </span>
                          )}
                        </h3>
                        <p className="text-xs font-medium text-slate-500 mt-0.5">
                          {activeChat.assignedAgent ? 'Assigned' : 'Searching for available agent...'}
                        </p>
                      </div>
                    </div>
                    <button onClick={handleDeleteChat} className="p-2 text-red-500 hover:text-white hover:bg-red-500 rounded-lg transition-colors border border-transparent hover:border-red-500/50" title="Delete Chat">
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col">
                    {messages.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                        <EnvelopeOpenIcon className="w-12 h-12 mb-4 opacity-50" />
                        <p>Send a message to start the conversation.</p>
                      </div>
                    ) : (
                      messages.map((msg, i) => {
                        const isMe = msg.senderType === 'customer'
                        const isSystem = msg.isSystem || msg.type === 'system'
                        
                        if (isSystem) {
                          return (
                            <div key={msg._id} className="flex justify-center my-4">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-white px-4 py-1.5 rounded-full border border-slate-200 shadow-sm">
                                {msg.content}
                              </span>
                            </div>
                          )
                        }

                        return (
                          <div key={msg._id} className={`flex gap-3 w-full max-w-[85%] ${isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
                            <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                              <div className="flex items-center gap-2 relative group">
                                {isMe && (
                                  <button onClick={() => handleDeleteMessage(msg._id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all absolute right-full mr-2 z-10">
                                    <TrashIcon className="w-4 h-4" />
                                  </button>
                                )}
                                <div 
                                  className={`px-4 py-3 text-[15px] leading-relaxed shadow-sm ${
                                    isMe 
                                      ? "bg-indigo-500 text-white rounded-2xl rounded-tr-sm shadow-indigo-500/20" 
                                      : "bg-white border border-slate-200 text-slate-800 rounded-2xl rounded-tl-sm"
                                  }`}
                                >
                                  {msg.type === 'image' && msg.fileUrl ? (
                                    <div className="mb-2">
                                      <img src={msg.fileUrl} alt="attachment" className="rounded-lg max-h-48 object-cover border border-white/20" />
                                    </div>
                                  ) : msg.type === 'file' && msg.fileUrl ? (
                                    <a href={msg.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 border bg-black/10 px-3 py-2 rounded-lg mb-2 hover:bg-black/20 transition-colors">
                                      <DocumentIcon className="w-5 h-5" />
                                      <span className="text-sm font-semibold underline underline-offset-2">Download Attachment</span>
                                    </a>
                                  ) : null}
                                  {msg.content}
                                </div>
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                                {new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </span>
                            </div>
                          </div>
                        )
                      })
                    )}
                    <div ref={messagesEndRef} className="h-4" />
                  </div>

                  <div className="p-4 bg-white border-t border-slate-200 flex-shrink-0 z-20">
                    {['resolved', 'closed'].includes(activeChat.status) ? (
                      activeChat.feedback ? (
                        <div className="text-center p-6 bg-slate-50 rounded-xl border border-slate-100">
                          <div className="text-xl font-bold text-slate-800 mb-2">Thank you for your feedback!</div>
                          <p className="text-sm text-slate-500 font-medium tracking-wide">
                            Your rating: <span className="text-yellow-400 text-lg">{'★'.repeat(activeChat.feedback.rating)}{'☆'.repeat(5 - activeChat.feedback.rating)}</span>
                          </p>
                        </div>
                      ) : (
                        <Card className="p-6 border-slate-200 shadow-sm bg-slate-50 w-full animate-fade-in relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/50 to-purple-50/50 pointer-events-none" />
                          <h4 className="font-extrabold text-slate-800 mb-2 text-lg text-center relative z-10">Rate your experience</h4>
                          <p className="text-center text-[13px] text-slate-500 mb-4 relative z-10">How was your support session with {activeChat.assignedAgent?.name || 'the agent'}?</p>
                          <form onSubmit={handleSubmitFeedback} className="flex flex-col gap-4 relative z-10">
                            <div className="flex justify-center gap-3 mt-2">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => setFeedbackRating(star)}
                                  className={`text-4xl focus:outline-none transition-transform hover:scale-110 drop-shadow-sm ${feedbackRating >= star ? 'text-yellow-400' : 'text-slate-300 hover:text-yellow-200'}`}
                                >
                                  ★
                                </button>
                              ))}
                            </div>
                            <textarea
                              value={feedbackComment}
                              onChange={(e) => setFeedbackComment(e.target.value)}
                              placeholder="Any additional comments? (optional)"
                              className="w-full bg-white border border-slate-200 rounded-xl p-3 text-[14px] text-slate-700 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all font-medium resize-none shadow-inner"
                              rows={2}
                            />
                            <Button type="submit" loading={submittingFeedback} className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold shadow-md shadow-indigo-600/20 py-3 mt-1 text-[15px]">
                              Submit Feedback
                            </Button>
                          </form>
                        </Card>
                      )
                    ) : (
                      <div className="relative flex flex-col bg-slate-50 border border-slate-200 rounded-xl focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all shadow-inner">
                        
                        {/* Attached File Preview inside the same box */}
                        {attachment && (
                          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white rounded-t-xl">
                            <div className="flex items-center gap-3">
                              <DocumentIcon className="w-5 h-5 text-indigo-500" />
                              <span className="text-sm font-bold text-slate-800 truncate max-w-[200px]">{attachment.filename}</span>
                            </div>
                            <button type="button" onClick={() => setAttachment(null)} className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                              <XMarkIcon className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                        
                        <div className="flex items-end px-2 py-2">
                          {/* Attachment Button */}
                          <div className="p-1">
                            <input type="file" ref={fileInputRef} onChange={handleAttachmentUpload} className="hidden" />
                            <button onClick={() => fileInputRef.current?.click()} disabled={uploadingFile} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-full transition-colors relative" title="Attach file">
                              <PaperClipIcon className="w-5 h-5" />
                              {uploadingFile && <span className="absolute inset-0 bg-slate-50/80 rounded-full flex items-center justify-center"><span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent animate-spin rounded-full" /></span>}
                            </button>
                          </div>

                          {/* Text Area */}
                          <textarea
                            ref={textareaRef}
                            value={newMessage}
                            onChange={handleTyping}
                            onKeyDown={handleKeyDown}
                            placeholder={attachment ? "Add an optional message..." : "Type your message..."}
                            className="flex-1 bg-transparent border-0 text-[15px] text-slate-800 focus:ring-0 resize-none py-2 px-3 placeholder-slate-400 max-h-32 w-full outline-none"
                            rows={1}
                          />

                          {/* Emoji & Send Buttons */}
                          <div className="p-1 flex items-center gap-1">
                            <div className="relative">
                              <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className={cx("p-2 rounded-full transition-colors", showEmojiPicker ? "text-indigo-600 bg-indigo-100" : "text-slate-400 hover:text-slate-700 hover:bg-slate-200/50")} title="Add emoji">
                                <FaceSmileIcon className="w-5 h-5" />
                              </button>
                              {showEmojiPicker && (
                                <div className="absolute bottom-full right-0 mb-4 z-50 animate-fade-in shadow-2xl rounded-2xl border border-slate-200">
                                  <EmojiPicker onEmojiClick={handleEmojiClick} theme="auto" emojiStyle="apple" />
                                </div>
                              )}
                            </div>
                            <button 
                              onClick={sendMessage}
                              disabled={(!newMessage.trim() && !attachment) || uploadingFile}
                              className="p-2.5 ml-1 bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_10px_rgba(99,102,241,0.3)] hover:shadow-[0_4px_15px_rgba(99,102,241,0.5)] transform active:scale-95"
                              title="Send Message"
                            >
                              <PaperAirplaneIcon className="w-5 h-5 -ml-0.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* CREATE TICKET MODAL */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <Card className="w-full max-w-lg shadow-2xl relative">
            <div className="p-6 border-b border-border">
              <h3 className="text-xl font-bold text-slate-800">Submit New Request</h3>
              <p className="text-sm text-slate-500 mt-1">Our support team will get back to you shortly.</p>
            </div>
            <form onSubmit={handleCreateTicket} className="p-6 space-y-5">
               <Input
                label="Subject"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Brief summary of your issue"
              />
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Description</label>
                <textarea
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Please provide as much detail as possible..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl text-[15px] text-slate-800 p-3 h-32 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1.5">Category</label>
                  <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="general">General Support</option>
                    <option value="technical">Technical Issue</option>
                    <option value="billing">Billing</option>
                    <option value="feature_request">Feature Request</option>
                    <option value="bug">Bug Report</option>
                    <option value="other">Other</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1.5">Priority</label>
                  <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button variant="ghost" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit" loading={submitting}>Submit Request</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  )
}
