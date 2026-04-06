import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { EnvelopeIcon, LockClosedIcon, UserIcon, CheckCircleIcon, BuildingOfficeIcon, UserGroupIcon, UserCircleIcon } from '@heroicons/react/24/outline'
import { Button, Input, Card } from '../components/ui'
import api from '../services/api'
import toast from 'react-hot-toast'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', department: 'Support', role: 'agent' })
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const ROLES = [
    { id: 'admin', icon: UserCircleIcon, title: 'Admin', desc: 'Full system access' },
    { id: 'agent', icon: UserGroupIcon, title: 'Agent', desc: 'Manage tickets & chats' },
    { id: 'customer', icon: UserIcon, title: 'Customer', desc: 'Access your support portal' }
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!agreed) return toast.error('You must agree to the Terms of Service')
    setLoading(true)
    try {
      await api.post('/auth/register', form)
      toast.success('Registration successful! Please log in.')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-base text-primary overflow-hidden">
      {/* LEFT HALF */}
      <div className="hidden lg:flex w-[40%] relative bg-base border-r border-border p-12 flex-col justify-between">
        {/* Animated Orbs */}
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-500/20 blur-[120px] mix-blend-screen pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-purple-500/20 blur-[120px] mix-blend-screen pointer-events-none animate-pulse" style={{ animationDuration: '10s', animationDelay: '2s' }} />

        <div className="relative z-10 space-y-8">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Connect X Logo" className="w-12 h-12 object-contain rounded-xl shadow-[0_0_15px_rgba(99,102,241,0.3)] bg-white/50 backdrop-blur-md p-1" />
            <span className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">ConnectX</span>
          </div>

          <div className="pt-12 space-y-6 max-w-md">
            <h1 className="text-4xl font-bold leading-tight">Join the next generation of support.</h1>
            <ul className="space-y-4">
              {[
                'Instant setup, zero configuration',
                'Bank-grade enterprise security',
                'Built for speed and scale'
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-3 text-secondary">
                  <CheckCircleIcon className="w-6 h-6 text-accent" />
                  <span className="text-lg">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* RIGHT HALF */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-8 lg:px-16 bg-surface lg:bg-transparent relative z-10 overflow-y-auto py-12">
        <div className="mx-auto w-full max-w-xl space-y-8">
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-bold text-primary tracking-tight">Create your account</h2>
            <p className="mt-2 text-sm text-secondary">Get started with ConnectX in seconds</p>
          </div>

          <Card className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-5">
                <Input
                  label="Full Name"
                  icon={UserIcon}
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="John Doe"
                />
                <Input
                  label="Email address"
                  type="email"
                  icon={EnvelopeIcon}
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="john@example.com"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-5">
                <Input
                  label="Password"
                  type="password"
                  icon={LockClosedIcon}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                />
                {form.role !== 'customer' && (
                  <Input
                    label="Department"
                    icon={BuildingOfficeIcon}
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="Support"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary mb-3">Profile Role</label>
                <div className="grid sm:grid-cols-2 gap-3">
                  {ROLES.map((r) => (
                    <div 
                      key={r.id} 
                      onClick={() => setForm({ ...form, role: r.id })}
                      className={`relative p-4 rounded-xl border cursor-pointer transition-all duration-200 flex gap-3 ${
                        form.role === r.id 
                          ? 'border-border-active bg-accent/5 shadow-glow' 
                          : 'border-border hover:border-white/20 hover:bg-hover bg-base'
                      }`}
                    >
                      <r.icon className={`w-6 h-6 flex-shrink-0 ${form.role === r.id ? 'text-accent' : 'text-secondary'}`} />
                      <div className="flex-1">
                        <p className={`text-sm font-semibold ${form.role === r.id ? 'text-primary' : 'text-secondary'}`}>{r.title}</p>
                        <p className="text-xs text-muted mt-0.5">{r.desc}</p>
                      </div>
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                        form.role === r.id ? 'border-accent' : 'border-border'
                      }`}>
                        {form.role === r.id && <div className="w-2 h-2 rounded-full bg-accent" />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  id="terms"
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="w-4 h-4 rounded border-border bg-base text-accent focus:ring-accent focus:ring-offset-base transition-colors duration-200"
                />
                <label htmlFor="terms" className="text-sm text-secondary">
                  I agree to the <a href="#" className="text-accent hover:text-accent-hover font-medium">Terms of Service</a> and <a href="#" className="text-accent hover:text-accent-hover font-medium">Privacy Policy</a>
                </label>
              </div>

              <Button type="submit" loading={loading} className="w-full">
                Register Account
              </Button>
            </form>
          </Card>

          <p className="text-center text-sm text-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-accent hover:text-accent-hover transition-colors">
              Sign in Instead
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
