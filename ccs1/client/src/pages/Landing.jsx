import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Landing() {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-brand-200 selection:text-brand-900 relative overflow-hidden">
      {/* Dynamic Mesh Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full bg-indigo-500/40 blur-[140px] mix-blend-multiply pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-fuchsia-500/40 blur-[140px] mix-blend-multiply pointer-events-none animate-pulse" style={{ animationDuration: '10s', animationDelay: '2s' }} />
      <div className="absolute top-[20%] right-[20%] w-[40%] h-[40%] rounded-full bg-blue-500/30 blur-[120px] mix-blend-multiply pointer-events-none animate-pulse" style={{ animationDuration: '12s', animationDelay: '1s' }} />
      <div className="absolute bottom-[10%] left-[20%] w-[30%] h-[30%] rounded-full bg-yellow-400/20 blur-[100px] mix-blend-multiply pointer-events-none animate-pulse" style={{ animationDuration: '14s', animationDelay: '3s' }} />

      {/* Header */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Connect X Logo" className="w-12 h-12 object-contain rounded-xl shadow-[0_0_15px_rgba(99,102,241,0.3)] bg-white/50 backdrop-blur-md p-1" />
          <span className="text-2xl font-black tracking-tight text-gray-900 drop-shadow-sm">Connect X</span>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/login')} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-rose-500 text-white font-bold text-sm hover:scale-105 hover:shadow-lg hover:shadow-rose-500/30 transition-all duration-300">
            Log in
          </button>
          <button onClick={() => navigate(user ? '/app' : '/register')} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold text-sm hover:scale-105 hover:shadow-lg hover:shadow-indigo-500/30 transition-all duration-300">
            {user ? 'Go to Dashboard' : 'Get Started'}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-col items-center text-center px-4 pt-32 pb-32 animate-slide-up">
        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/60 border border-indigo-100/50 backdrop-blur-md mb-10 text-sm font-bold text-indigo-700 shadow-sm transition-transform hover:scale-105 cursor-default">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
          </span>
          Connect X is now in open beta
        </div>
        
        <h1 className="text-6xl md:text-8xl font-black text-slate-900 tracking-tighter max-w-5xl leading-[1.1] mb-8">
          Seamless communication. <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600">
            Exceptional experiences.
          </span>
        </h1>
        
        <p className="text-xl md:text-2xl text-slate-600 mb-12 max-w-3xl leading-relaxed font-medium">
          Unify your tickets, live chats, and emails into one incredibly fast, beautifully crafted workspace designed for modern teams.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <button onClick={() => navigate('/register')} className="px-10 py-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-xl hover:scale-105 hover:shadow-2xl hover:shadow-indigo-500/30 transition-all duration-300">
            Start for free
          </button>
          <button onClick={() => navigate('/login')} className="px-10 py-5 rounded-2xl bg-white/70 backdrop-blur-md text-slate-800 font-bold text-xl border border-white/50 hover:bg-white hover:shadow-xl transition-all duration-300 shadow-sm">
            See how it works
          </button>
        </div>
      </main>

      {/* Grid Features */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { title: 'Omnichannel Inbox', desc: 'Manage emails and tickets from a unified dashboard.', icon: '📬' },
            { title: 'Live Chat', desc: 'Interact with your customers in real-time instantly.', icon: '💬' },
            { title: 'Customer Profiles', desc: 'Rich profiles and context for every conversation.', icon: '👥' },
          ].map((f, i) => (
            <div key={i} className="p-10 rounded-[32px] bg-white/60 backdrop-blur-2xl border border-white/60 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_-15px_rgba(79,70,229,0.15)] transition-all duration-500 group hover:-translate-y-2 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              <div className="w-16 h-16 bg-gradient-to-br from-indigo-50 to-violet-50 rounded-2xl flex items-center justify-center text-4xl mb-6 shadow-sm border border-indigo-100/50">{f.icon}</div>
              <h3 className="text-2xl font-bold text-slate-900 mb-3 tracking-tight">{f.title}</h3>
              <p className="text-slate-500 leading-relaxed font-medium">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-gray-200/50 bg-white py-8 text-center text-sm text-gray-500 font-medium mt-10">
        <p>&copy; {new Date().getFullYear()} Connect X. All rights reserved.</p>
      </footer>
    </div>
  )
}
