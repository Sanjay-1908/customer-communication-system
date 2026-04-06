import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import api from '../services/api'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export const SocketProvider = ({ children }) => {
  const { user } = useAuth()
  const socketRef = useRef(null)
  const [onlineUsers, setOnlineUsers] = useState([])
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    if (!user) return

    // Fetch initial notifications
    api.get('/notifications')
      .then(({ data }) => setNotifications(data.notifications || []))
      .catch(err => console.warn('Failed to load notifications', err))

    const socketUrl = import.meta.env.VITE_API_URL || '/';
    socketRef.current = io(socketUrl, { withCredentials: true, transports: ['websocket', 'polling'] })
    const socket = socketRef.current

    socket.on('connect', () => {
      socket.emit('user:join', user._id)
    })

    socket.on('users:online', (users) => setOnlineUsers(users))

    socket.on('notification:new', (notif) => {
      setNotifications(prev => [notif, ...prev].slice(0, 50))
    })

    socket.on('ticket:new', (ticket) => {
      setNotifications(prev => [{
        type: 'ticket',
        message: `New ticket: ${ticket.title}`,
        timestamp: new Date().toISOString(),
      }, ...prev].slice(0, 50))
    })

    return () => {
      socket.disconnect()
    }
  }, [user])

  const joinChat = (chatId) => socketRef.current?.emit('chat:join', chatId)
  const leaveChat = (chatId) => socketRef.current?.emit('chat:leave', chatId)
  const sendSocketMessage = (data) => socketRef.current?.emit('chat:message', data)
  const sendTyping = (data) => socketRef.current?.emit('chat:typing', data)

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      onlineUsers,
      notifications,
      joinChat,
      leaveChat,
      sendSocketMessage,
      sendTyping,
    }}>
      {children}
    </SocketContext.Provider>
  )
}

export const useSocket = () => useContext(SocketContext)
