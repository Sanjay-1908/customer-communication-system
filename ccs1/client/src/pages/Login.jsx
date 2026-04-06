import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { EnvelopeIcon, LockClosedIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { Button, Input, Card } from '../components/ui'
import api from '../services/api'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [resetLoading, setResetLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { user } = await login(email, password)
      if (user.role === 'customer') {
        navigate('/portal')
      } else {
        navigate('/app')
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setResetLoading(true)
    setMessage({ type: '', text: '' })
    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail, newPassword })
      setMessage({ type: 'success', text: res.data.message })
      setTimeout(() => {
        setShowForgot(false)
        setMessage({ type: '', text: '' })
        setEmail(resetEmail)
      }, 3000)
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to reset password' })
    } finally {
      setResetLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-base text-primary overflow-hidden">
      {/* LEFT HALF */}
      <div className="hidden lg:flex w-1/2 relative bg-base border-r border-border p-12 flex-col justify-between">
        {/* Animated Orbs */}
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-500/20 blur-[120px] mix-blend-screen pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-purple-500/20 blur-[120px] mix-blend-screen pointer-events-none animate-pulse" style={{ animationDuration: '10s', animationDelay: '2s' }} />

        <div className="relative z-10 space-y-8">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Connect X Logo" className="w-12 h-12 object-contain rounded-xl shadow-[0_0_15px_rgba(99,102,241,0.3)] bg-white/50 backdrop-blur-md p-1" />
            <span className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">ConnectX</span>
          </div>

          <div className="pt-12 space-y-6 max-w-md">
            <h1 className="text-4xl font-bold leading-tight">The communication platform for modern enterprises.</h1>
            <ul className="space-y-4">
              {[
                'Omnichannel unified inbox',
                'Real-time customer live chat',
                'Advanced ticket routing & workflows'
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-3 text-secondary">
                  <CheckCircleIcon className="w-6 h-6 text-accent" />
                  <span className="text-lg">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Testimonial */}
        <div className="relative z-10">
          <Card className="p-6 bg-surface/50 border-border/50 max-w-lg">
            <p className="italic text-secondary mb-4 text-sm leading-relaxed">
              "ConnectX transformed our support operations overnight. The dark mode is gorgeous, and the real-time chat feels instantaneous. Highly recommended for scaling teams."
            </p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center font-bold text-sm text-white">SA</div>
              <div>
                <p className="text-sm font-semibold text-primary">Sarah Adams</p>
                <p className="text-xs text-muted">VP of Customer Success, TechCorp</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* RIGHT HALF */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-12 lg:px-24 bg-surface lg:bg-transparent relative z-10 w-full max-w-2xl mx-auto lg:max-w-none">
        <div className="mx-auto w-full max-w-md space-y-8">
          <div className="flex bg-surface p-1 rounded-xl border border-border shadow-sm mb-6 w-full max-w-[240px]">
            <button className="flex-1 py-2 rounded-lg text-sm font-bold bg-gradient-to-r from-accent to-accent-hover text-white shadow-md transition-all">
              Sign In
            </button>
            <button onClick={() => navigate('/register')} className="flex-1 py-2 text-sm font-semibold text-secondary hover:text-primary transition-all">
              Sign Up
            </button>
          </div>

          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-bold text-primary tracking-tight">Welcome back</h2>
            <p className="mt-2 text-sm text-secondary">Sign in to your account to continue</p>
          </div>

          <Card className="p-6 sm:p-8">
            {!showForgot ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <Input
                  label="Email address"
                  type="email"
                  icon={EnvelopeIcon}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ccs.com"
                />
                <div>
                  <Input
                    label="Password"
                    type="password"
                    icon={LockClosedIcon}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <div className="flex justify-end mt-2">
                    <button 
                      type="button"
                      onClick={() => { setShowForgot(true); setResetEmail(email); }}
                      className="text-xs font-medium text-accent hover:text-accent-hover transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

                <Button type="submit" loading={loading} className="w-full mt-2">
                  Sign in
                </Button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-5 animate-fade-in">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-bold text-primary">Reset Password</h3>
                  <button 
                    type="button" 
                    onClick={() => setShowForgot(false)}
                    className="text-xs text-secondary hover:text-primary transition-colors"
                  >
                    Back to Login
                  </button>
                </div>

                {message.text && (
                  <div className={`p-3 rounded-lg text-sm font-medium ${message.type === 'success' ? 'bg-success/10 text-success border border-success/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                    {message.text}
                  </div>
                )}

                <Input
                  label="Registered Email"
                  type="email"
                  icon={EnvelopeIcon}
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="your@email.com"
                />
                <Input
                  label="New Password"
                  type="password"
                  icon={LockClosedIcon}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                />

                <Button type="submit" loading={resetLoading} className="w-full mt-2">
                  Update Password
                </Button>
              </form>
            )}


          </Card>

          <p className="text-center text-sm text-secondary">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-accent hover:text-accent-hover transition-colors">
              Register now
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
