import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Spinner, Avatar, StatusBadge } from '../components/ui'
import { useSocket } from '../context/SocketContext'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { TrashIcon } from '@heroicons/react/24/outline'

export default function ChatDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { joinChat, leaveChat, socket } = useSocket()
  const [chat, setChat] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [typing, setTyping] = useState(null)
  const bottomRef = useRef(null)
  const typingTimeout = useRef(null)

  const fetchChat = useCallback(async () => {
    try {
      const res = await api.get(`/chats/${id}`)
      setChat(res.data.chat)
    } catch {
      navigate('/app/chats')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchChat()
    joinChat(id)
    return () => leaveChat(id)
  }, [id])

  useEffect(() => {
    if (!socket) return

    socket.on('chat:message', ({ message: msg }) => {
      setChat(prev => prev ? { ...prev, messages: [...prev.messages, msg] } : prev)
    })

    socket.on('chat:typing', ({ userName, isTyping }) => {
      setTyping(isTyping ? userName : null)
    })

    socket.on('chat:messageDeleted', (data) => {
      if (data.chatId === id) {
        setChat(prev => prev ? { ...prev, messages: prev.messages.filter(m => m._id !== data.messageId) } : prev)
      }
    })

    return () => {
      socket.off('chat:message')
      socket.off('chat:typing')
      socket.off('chat:messageDeleted')
    }
  }, [socket, id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chat?.messages])

  const handleTyping = (val) => {
    setMessage(val)
    socket?.emit('chat:typing', { chatId: id, userId: user._id, userName: user.name, isTyping: true })
    clearTimeout(typingTimeout.current)
    typingTimeout.current = setTimeout(() => {
      socket?.emit('chat:typing', { chatId: id, userId: user._id, userName: user.name, isTyping: false })
    }, 1500)
  }

  const sendMessage = async () => {
    if (!message.trim() || sending) return
    setSending(true)
    try {
      await api.post(`/chats/${id}/messages`, { content: message })
      setMessage('')
    } catch {
      toast.error('Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const handleDeleteMessage = async (msgId) => {
    if (!window.confirm('Delete this message?')) return
    try {
      await api.delete(`/chats/${id}/messages/${msgId}`)
      toast.success('Message deleted')
    } catch {
      toast.error('Failed to delete message')
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const updateStatus = async (status) => {
    try {
      const res = await api.put(`/chats/${id}`, { status })
      setChat(prev => ({ ...prev, status }))
      toast.success(`Chat ${status}`)
    } catch {
      toast.error('Update failed')
    }
  }

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>
  if (!chat) return null

  return (
    <div className="flex gap-5 h-[calc(100vh-120px)] max-w-6xl animate-fade-in">
      {/* Chat window */}
      <div className="flex-1 card flex flex-col min-w-0">
        {/* Header */}
        <div className="flex items-center gap-4 px-5 py-4 border-b border-gray-100">
          <button onClick={() => navigate('/app/chats')} className="text-gray-400 hover:text-gray-600">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <Avatar name={chat.customer?.name} size="lg" />
          <div className="flex-1">
            <p className="font-semibold text-gray-900">{chat.customer?.name}</p>
            <p className="text-xs text-gray-400">{chat.customer?.company} · {chat.subject}</p>
          </div>
          <StatusBadge status={chat.status} />
          {chat.status === 'active' && (
            <button onClick={() => updateStatus('resolved')} className="btn-secondary text-xs">
              Resolve
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {chat.messages?.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-4xl mb-2">👋</p>
              <p className="text-gray-500 text-sm">No messages yet. Start the conversation!</p>
            </div>
          )}
          {chat.messages?.map((msg, i) => {
            const isMe = msg.sender?._id === user._id || msg.sender === user._id
            return (
              <div key={msg._id || i} className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                {!isMe && <Avatar name={msg.sender?.name || chat.customer?.name} size="sm" />}
                <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                  {!isMe && (
                    <span className="text-xs text-gray-400 mb-1 px-1">{msg.sender?.name || chat.customer?.name}</span>
                  )}
                  <div className="flex items-center gap-2 relative group">
                    {(isMe || user?.role === 'admin') && (
                      <button onClick={() => handleDeleteMessage(msg._id)} className={`p-1 text-red-500 hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-all absolute top-1/2 -translate-y-1/2 z-10 ${isMe ? 'right-full mr-2' : 'left-full ml-2'}`}>
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    )}
                    <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                      isMe
                        ? 'bg-brand-600 text-white rounded-br-sm'
                        : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                  <span className="text-xs text-gray-300 mt-1 px-1">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )
          })}
          {typing && (
            <div className="flex items-center gap-2">
              <div className="bg-gray-100 rounded-2xl px-4 py-2.5 text-sm text-gray-400 italic">
                {typing} is typing...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-5 py-4 border-t border-gray-100">
          <div className="flex items-end gap-3">
            <textarea
              className="input flex-1 resize-none"
              rows={2}
              placeholder="Type a message... (Enter to send)"
              value={message}
              onChange={e => handleTyping(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={chat.status === 'closed'}
            />
            <button
              onClick={sendMessage}
              disabled={!message.trim() || sending || chat.status === 'closed'}
              className="btn-primary flex-shrink-0 px-5 py-3"
            >
              {sending ? '...' : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
          </div>
          {chat.status === 'closed' && (
            <p className="text-xs text-gray-400 mt-2 text-center">This chat is closed.</p>
          )}
        </div>
      </div>

      {/* Customer sidebar */}
      <div className="w-64 space-y-4 flex-shrink-0">
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Customer Info</h3>
          <div className="flex items-center gap-3 mb-4">
            <Avatar name={chat.customer?.name} size="lg" />
            <div>
              <p className="font-medium text-gray-800 text-sm">{chat.customer?.name}</p>
              <p className="text-xs text-gray-400">{chat.customer?.company}</p>
            </div>
          </div>
          <div className="space-y-2 text-xs text-gray-500">
            <p>📧 {chat.customer?.email}</p>
            {chat.customer?.phone && <p>📞 {chat.customer?.phone}</p>}
          </div>
        </div>

        <div className="card p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Chat Actions</h3>
          <div className="space-y-2">
            {chat.status === 'active' && (
              <>
                <button onClick={() => updateStatus('waiting')} className="btn-secondary w-full justify-center text-xs">
                  Mark as Waiting
                </button>
                <button onClick={() => updateStatus('resolved')} className="w-full justify-center text-xs btn bg-green-600 text-white hover:bg-green-700">
                  ✓ Resolve Chat
                </button>
              </>
            )}
            {chat.status !== 'closed' && (
              <button onClick={() => updateStatus('closed')} className="btn-secondary w-full justify-center text-xs text-red-500">
                Close Chat
              </button>
            )}
          </div>
        </div>

        <div className="card p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Details</h3>
          <div className="space-y-1.5 text-xs text-gray-500">
            <p>Subject: {chat.subject}</p>
            <p>Agent: {chat.assignedAgent?.name || 'Unassigned'}</p>
            <p>Messages: {chat.messages?.length || 0}</p>
            <p>Started: {new Date(chat.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
