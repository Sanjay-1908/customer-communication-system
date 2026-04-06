import { useState, useEffect, useRef } from 'react'
import api from '../services/api'
import { useSocket } from '../context/SocketContext'
import { useAuth } from '../context/AuthContext'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Avatar, StatusBadge, EmptyState, Skeleton, Badge, Button } from '../components/ui'
import { 
  ChatBubbleLeftRightIcon, PaperClipIcon, FaceSmileIcon, 
  PaperAirplaneIcon, EllipsisHorizontalIcon, TicketIcon, TrashIcon, DocumentIcon, XMarkIcon
} from '@heroicons/react/24/outline'
import EmojiPicker from 'emoji-picker-react'

const cx = (...classes) => classes.filter(Boolean).join(' ')

export default function Chats() {
  const { user } = useAuth()
  const { socket, onlineUsers } = useSocket()
  const [searchParams, setSearchParams] = useSearchParams()
  
  const [chats, setChats] = useState([])
  const [loadingChats, setLoadingChats] = useState(true)
  const [filter, setFilter] = useState('active')
  const [search, setSearch] = useState('')
  
  const [activeChat, setActiveChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [typingTimer, setTypingTimer] = useState(null)
  
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [attachment, setAttachment] = useState(null)
  
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    api.get('/chats').then(({ data }) => {
      setChats(data.chats)
      setLoadingChats(false)
    }).catch(err => console.warn('Chats list fetch error:', err.message))
  }, [])

  useEffect(() => {
    const custId = searchParams.get('cust')
    if (custId) {
      const initChat = async () => {
        try {
          const { data } = await api.post('/chats', { customer: custId })
          setChats(prev => {
            if (!prev.find(c => c._id === data.chat._id)) {
              return [data.chat, ...prev]
            }
            return prev
          })
          setActiveChat(data.chat)
          setSearchParams({})
        } catch (err) {
          console.warn('Failed to start chat:', err.message)
        }
      }
      initChat()
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    if (!activeChat) return
    setLoadingMessages(true)
    api.get(`/chats/${activeChat._id}`).then(({ data }) => {
      setMessages(data.chat.messages)
      setLoadingMessages(false)
      scrollToBottom()
    }).catch(err => console.warn('Messages fetch error:', err.message))
    socket?.emit('chat:join', activeChat._id)
    return () => socket?.emit('chat:leave', activeChat._id)
  }, [activeChat, socket])

  useEffect(() => {
    if (!socket) return
    socket.on('chat:message', (data) => {
      const message = data.message;
      if (activeChat && data.chatId === activeChat._id) {
        setMessages(prev => [...prev, message])
        scrollToBottom()
      }
      setChats(prev => prev.map(c => 
        c._id === data.chatId
          ? { ...c, lastMessage: message, unreadCount: (c._id === activeChat?._id ? 0 : (c.unreadCount || 0) + 1) }
          : c
      ).sort((a,b) => new Date(b.lastMessage?.createdAt || 0) - new Date(a.lastMessage?.createdAt || 0)))
    })
    socket.on('chat:deleted', (data) => {
      setChats(prev => prev.filter(c => c._id !== data.chatId))
      setActiveChat(prevActiveChat => {
        if (prevActiveChat && data.chatId === prevActiveChat._id) {
          if (data.deletedBy !== user?._id) {
             toast('The current chat was deleted.', { icon: '🗑️' })
          }
          return null
        }
        return prevActiveChat
      })
    })
    socket.on('chat:messageDeleted', (data) => {
      if (activeChat && data.chatId === activeChat._id) {
        setMessages(prev => prev.filter(m => m._id !== data.messageId))
      }
    })
    
    return () => {
      socket.off('chat:message')
      socket.off('chat:deleted')
      socket.off('chat:messageDeleted')
    }
  }, [socket, activeChat])

  const scrollToBottom = () => setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)

  const handleSend = async (e) => {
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
      console.error(err)
      toast.error('Failed to send message')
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

  const handleUpdateStatus = async (status) => {
    if (!activeChat) return
    try {
      const { data } = await api.put(`/chats/${activeChat._id}`, { status })
      setActiveChat(data.chat)
      setChats(prev => prev.map(c => c._id === data.chat._id ? data.chat : c))
      toast.success(`Chat marked as ${status}`)
    } catch (err) {
      toast.error(`Failed to update status to ${status}`)
    }
  }

  const handleAcceptChat = async () => {
    try {
      const { data } = await api.put(`/chats/${activeChat._id}`, { assignedAgent: user._id })
      setActiveChat(data.chat)
      setChats(prev => prev.map(c => c._id === data.chat._id ? data.chat : c))
      toast.success('Chat request accepted')
    } catch (err) {
      toast.error('Failed to accept chat')
    }
  }

  const handleDeleteChat = async () => {
    if (!activeChat) return
    if (!window.confirm('Are you sure you want to delete this chat completely?')) return
    
    try {
      await api.delete(`/chats/${activeChat._id}`)
      toast.success('Chat deleted')
      setChats(prev => prev.filter(c => c._id !== activeChat._id))
      setActiveChat(null)
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to delete chat')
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

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const adjustTextareaHeight = (e) => {
    e.target.style.height = 'auto'
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
  }

  const handleTyping = (e) => {
    setNewMessage(e.target.value)
    adjustTextareaHeight(e)
    if (socket && activeChat) {
      socket.emit('chat:typing', { chatId: activeChat._id, userId: user._id })
      clearTimeout(typingTimer)
      setTypingTimer(setTimeout(() => socket.emit('chat:typing', { chatId: activeChat._id, userId: user._id, stop: true }), 1000))
    }
  }

  // Derived
  const filteredChats = chats.filter(c => 
    (filter === 'all' || c.status === filter) &&
    (c.customer?.name.toLowerCase().includes(search.toLowerCase()))
  )

  const TABS = [
    { id: 'all', label: 'All' },
    { id: 'active', label: 'Active' },
    { id: 'waiting', label: 'Waiting' },
    { id: 'resolved', label: 'Resolved' }
  ]

  return (
    <div className="flex h-[calc(100vh-56px)] -m-4 sm:-m-6 lg:-m-8 bg-base overflow-hidden relative border-t border-border">
      
      {/* LEFT PANEL */}
      <div className="w-full sm:w-[320px] md:w-[380px] flex-shrink-0 flex flex-col border-r border-border bg-base/80 z-20 absolute lg:static inset-y-0 left-0 transition-transform duration-300 transform lg:translate-x-0 backdrop-blur-md">
        
        {/* Header */}
        <div className="p-5 border-b border-border bg-surface/30">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-primary flex items-center gap-3 tracking-tight">
              Live Chats <Badge color="indigo" className="font-bold">{chats.length}</Badge>
            </h2>
            {user?.role !== 'admin' && (
              <Button size="sm" variant="ghost" className="h-8 shadow-none border border-border/50 text-xs">+ New Chat</Button>
            )}
          </div>
          <div className="flex gap-1 bg-elevated p-1.5 rounded-xl border border-border/50 shadow-inner">
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={cx(
                  "flex-1 text-[11px] font-bold tracking-widest uppercase py-2 rounded-lg transition-all",
                  filter === t.id ? "bg-card border border-border text-accent shadow-sm" : "text-secondary hover:text-primary transition-colors border border-transparent"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto w-full pb-12 scroolbar-hide">
          {loadingChats ? (
            <div className="p-4 space-y-4">
              {[1,2,3,4].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center">
              <ChatBubbleLeftRightIcon className="w-12 h-12 text-muted mb-4" />
              <p className="text-sm font-medium text-secondary">No chats found.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/30">
              {filteredChats.map(chat => {
                const isActive = activeChat?._id === chat._id
                const isOnline = onlineUsers?.includes(chat.customer?._id)
                return (
                  <div
                    key={chat._id}
                    onClick={() => setActiveChat(chat)}
                    className={cx(
                      "p-4 cursor-pointer transition-all border-l-4 relative group w-full text-left",
                      isActive ? "bg-accent/5 border-l-accent" : "border-l-transparent hover:bg-hover border-b border-b-border/30"
                    )}
                  >
                    <div className="flex items-start gap-4">
                      <div className="relative flex-shrink-0">
                        <Avatar name={chat.customer?.name} size="md" />
                        {isOnline && <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-[2px] border-base" />}
                      </div>
                      <div className="flex-1 min-w-0 pr-6">
                        <div className="flex justify-between items-start mb-0.5">
                          <p className={cx("text-[15px] truncate pr-2", isActive ? "font-bold text-primary" : "font-semibold text-secondary group-hover:text-primary transition-colors")}>
                            {chat.customer?.name}
                          </p>
                          <span className="text-[10px] uppercase font-bold text-muted whitespace-nowrap pt-1 tracking-wider">
                            {chat.lastMessage ? new Date(chat.lastMessage.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : 'NEW'}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-muted truncate mb-1.5 uppercase tracking-wide">{chat.customer?.company || 'No Company'}</p>
                        <p className={cx("text-[13px] truncate", chat.unreadCount > 0 ? "text-primary font-medium" : "text-secondary")}>
                          {chat.lastMessage?.content || "No messages yet"}
                        </p>
                      </div>
                      {chat.unreadCount > 0 && (
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 mt-1">
                          <span className="w-5 h-5 flex items-center justify-center bg-accent text-white text-[10px] font-bold rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]">
                            {chat.unreadCount}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex-1 flex flex-col bg-base relative z-10 w-full overflow-hidden">
        {!activeChat ? (
          <EmptyState 
            icon={ChatBubbleLeftRightIcon}
            title="Select a conversation"
            description="Choose an active chat from the left panel to start messaging with your customer in real-time."
          />
        ) : (
          <>
            {/* Chat Header */}
            <div className="px-6 py-4 border-b border-border bg-surface/50 flex items-center justify-between flex-shrink-0 backdrop-blur-md z-20 shadow-sm">
              <div className="flex items-center gap-4">
                <Avatar name={activeChat.customer?.name} size="md" />
                <div>
                  <h3 className="text-[15px] font-bold text-primary flex items-center gap-2">
                    {activeChat.customer?.name}
                    <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase bg-elevated border border-border px-2 py-0.5 rounded-md text-secondary ml-2">
                      <span className={`w-1.5 h-1.5 rounded-full ${onlineUsers?.includes(activeChat.customer?._id) ? 'bg-green-500' : 'bg-muted'}`} />
                      {onlineUsers?.includes(activeChat.customer?._id) ? 'Online' : 'Offline'}
                    </span>
                    {!activeChat.assignedAgent && (
                      <Badge color="amber" className="ml-2 shadow-sm text-[10px] px-2 uppercase shadow-amber-500/20">Unassigned Reqeust</Badge>
                    )}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[12px] font-medium text-muted">{activeChat.customer?.company || 'No Company'}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={activeChat.status} />
                {activeChat.ticket && (
                  <Button size="sm" variant="ghost" className="hidden sm:flex border border-border/50 text-xs" onClick={() => window.open(`/app/tickets/${activeChat.ticket}`)}>
                    <TicketIcon className="w-4 h-4" /> View Ticket
                  </Button>
                )}
                <Button 
                  size="sm" 
                  variant="secondary" 
                  className="border-border shadow-sm text-xs"
                  onClick={() => handleUpdateStatus('resolved')}
                  disabled={activeChat.status === 'resolved' || activeChat.status === 'closed'}
                >
                  Resolve
                </Button>
                <button onClick={handleDeleteChat} className="p-2 text-red-500 hover:text-white hover:bg-red-500 rounded-lg transition-colors border border-transparent hover:border-red-500/50" title="Delete Chat">
                  <TrashIcon className="w-5 h-5" />
                </button>
                <button className="p-2 text-secondary hover:text-primary hover:bg-hover rounded-lg transition-colors border border-transparent hover:border-border/50"><EllipsisHorizontalIcon className="w-5 h-5" /></button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col bg-gradient-to-b from-base to-surface/30">
              {loadingMessages ? (
                <div className="flex-1 flex items-center justify-center"><div className="w-8 h-8 rounded-full border-border border-t-accent animate-spin border-2" /></div>
              ) : messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-secondary">
                  <ChatBubbleLeftRightIcon className="w-12 h-12 mb-4 opacity-50" />
                  <p>No messages in this chat yet.</p>
                </div>
              ) : (
                messages.map((msg, i) => {
                  const isAgent = msg.senderType !== 'customer'
                  const isMe = msg.sender?._id === user._id || msg.sender === user._id
                  const isAdmin = user?.role === 'admin'
                  const showAvatar = i === 0 || messages[i-1].senderType !== msg.senderType
                  
                  if (msg.isSystem) {
                    return (
                      <div key={msg._id} className="flex justify-center my-6">
                        <span className="text-[10px] font-bold text-muted uppercase tracking-wider bg-elevated/80 px-4 py-1.5 rounded-full border border-border border-b-0 shadow-sm">
                          {msg.content}
                        </span>
                      </div>
                    )
                  }

                  return (
                    <div key={msg._id} className={`flex gap-3 w-full max-w-3xl ${isAgent ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
                      <div className="w-8 flex-shrink-0 flex items-end">
                        {showAvatar && (
                          <div className={cx(isAgent ? "hidden" : "block")}>
                            <Avatar name={isAgent ? user?.name : activeChat.customer?.name} size="sm" />
                          </div>
                        )}
                      </div>
                      <div className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'} max-w-[85%]`}>
                        {showAvatar && <span className="text-[11px] font-bold text-secondary mb-1.5 ml-1 tracking-wide">{isAgent ? user?.name : activeChat.customer?.name}</span>}
                        <div className="flex items-center gap-2 relative group">
                          {(isMe || isAdmin) && (
                            <button onClick={() => handleDeleteMessage(msg._id)} className="p-1.5 text-red-500 hover:bg-red-50/20 rounded-lg opacity-0 group-hover:opacity-100 transition-all absolute right-full mr-2 z-10">
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          )}
                          <div 
                            className={cx(
                              "px-4 py-3 rounded-2xl text-[15px] relative cursor-default leading-relaxed",
                              isAgent 
                                ? "bg-gradient-to-br from-accent to-accent-hover text-white rounded-br-[4px] shadow-glow" 
                                : "bg-surface border border-border text-primary rounded-bl-[4px] shadow-md"
                            )}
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
                            {/* Custom CSS Hover Tooltip */}
                            <div className={`absolute top-1/2 -translate-y-1/2 ${isAgent ? 'right-full mr-12' : 'left-full ml-2'} opacity-0 group-hover:opacity-100 transition-opacity bg-elevated border border-border text-secondary text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded whitespace-nowrap pointer-events-none z-50 shadow-lg`}>
                              {new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>

            {/* Message Input */}
            <div className="p-4 bg-surface border-t border-border flex-shrink-0 z-20">
              <div className="max-w-4xl mx-auto">
                {user?.role === 'agent' && !activeChat.assignedAgent ? (
                  <div className="flex flex-col items-center justify-center p-6 bg-accent/5 border border-accent/20 rounded-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-5"><ChatBubbleLeftRightIcon className="w-32 h-32" /></div>
                    <p className="text-primary font-bold mb-1 text-lg">New Incoming Support Request</p>
                    <p className="text-secondary text-sm mb-4">You are viewing an unassigned live chat. To respond, you must accept it.</p>
                    <Button onClick={handleAcceptChat} className="w-full max-w-sm shadow-glow text-[15px] py-3 tracking-wide">Take Request & Start Chat</Button>
                  </div>
                ) : (
                  <>
                    <div className="relative flex flex-col bg-base border border-border rounded-xl focus-within:border-accent focus-within:ring-1 focus-within:ring-accent transition-all shadow-sm">
                      
                      {/* Attached File Preview inside the same box */}
                      {attachment && (
                        <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 bg-elevated/30 rounded-t-xl">
                          <div className="flex items-center gap-3">
                            <DocumentIcon className="w-5 h-5 text-accent" />
                            <span className="text-sm font-bold text-primary truncate max-w-[200px]">{attachment.filename}</span>
                          </div>
                          <button type="button" onClick={() => setAttachment(null)} className="text-secondary hover:text-danger hover:bg-danger/10 p-1.5 rounded-lg transition-colors">
                            <XMarkIcon className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                      
                      <div className="flex items-end px-2 py-2">
                        {/* Attachment Button */}
                        <div className="p-1">
                          <input type="file" ref={fileInputRef} onChange={handleAttachmentUpload} className="hidden" />
                          <button onClick={() => fileInputRef.current?.click()} disabled={uploadingFile} className="p-2 text-secondary hover:text-primary hover:bg-hover rounded-full transition-colors relative" title="Attach file">
                            <PaperClipIcon className="w-5 h-5" />
                            {uploadingFile && <span className="absolute inset-0 bg-base/80 rounded-full flex items-center justify-center"><span className="w-4 h-4 border-2 border-accent border-t-transparent animate-spin rounded-full" /></span>}
                          </button>
                        </div>

                        {/* Text Area */}
                        <textarea
                          ref={textareaRef}
                          value={newMessage}
                          onChange={handleTyping}
                          onKeyDown={handleKeyDown}
                          placeholder={attachment ? "Add an optional message..." : "Type your message..."}
                          className="flex-1 bg-transparent border-0 text-[15px] text-primary focus:ring-0 resize-none py-2 px-3 placeholder-muted max-h-32 scrollbar-hide w-full"
                          rows={1}
                        />

                        {/* Emoji & Send Buttons */}
                        <div className="p-1 flex items-center gap-1">
                          <div className="relative">
                            <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className={cx("p-2 rounded-full transition-colors", showEmojiPicker ? "text-accent bg-accent/10" : "text-secondary hover:text-primary hover:bg-hover")} title="Add emoji">
                              <FaceSmileIcon className="w-5 h-5" />
                            </button>
                            {showEmojiPicker && (
                              <div className="absolute bottom-full right-0 mb-4 z-50 animate-fade-in shadow-2xl rounded-2xl border border-border">
                                <EmojiPicker onEmojiClick={handleEmojiClick} theme="auto" emojiStyle="apple" />
                              </div>
                            )}
                          </div>
                          <button 
                            onClick={handleSend}
                            disabled={(!newMessage.trim() && !attachment) || uploadingFile}
                            className="p-2.5 ml-1 bg-accent text-white rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_10px_rgba(99,102,241,0.3)] hover:shadow-[0_4px_15px_rgba(99,102,241,0.5)] transform active:scale-95"
                            title="Send Message"
                          >
                            <PaperAirplaneIcon className="w-5 h-5 -ml-0.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-center mt-3 opacity-60">
                      <span className="text-[10px] font-bold text-muted uppercase tracking-widest flex items-center gap-2">
                        Press <span className="px-1.5 py-0.5 rounded border border-border/50 bg-elevated">Enter</span> to send 
                        <span className="mx-1">•</span> 
                        <span className="px-1.5 py-0.5 rounded border border-border/50 bg-elevated">Shift + Enter</span> for new line
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
