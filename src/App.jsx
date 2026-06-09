import { useState, useRef, useEffect, useCallback, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  BarChart3, 
  LayoutDashboard, 
  Layers, 
  MessageSquareCode, 
  FileText, 
  Settings, 
  Search, 
  Plus, 
  Bell, 
  ChevronLeft, 
  Menu,
  Zap,
  Sparkles,
  Bot,
  BrainCircuit,
  PieChart,
  Calendar,
  Users,
  AlertCircle,
  TrendingUp,
  Cpu,
  Monitor,
  Terminal,
  FolderKanban,
  Files,
  CpuIcon
} from "lucide-react"
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts'
import { cn } from "./lib/utils"

// ─── NEW VIEWS ───────────────────────────────────────────────────────────────
// We will separate these into sub-components for cleanliness
import DashboardView from "./views/DashboardView"
import BoardView from "./views/BoardView"
import StudioView from "./views/StudioView"
import NexusView from "./views/NexusView"

const VIEWS = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, component: DashboardView },
  { id: 'nexus',     label: 'Nexus AI',  icon: <MessageSquareCode size={20} />, component: NexusView },
  { id: 'board',     label: 'Board',     icon: <Layers size={20} />, component: BoardView },
  { id: 'studio',    label: 'Studio',    icon: <FileText size={20} />, component: StudioView },
]

export default function App() {
  const [activeView, setActiveView] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeProject, setActiveProject] = useState({
    id: 'p1',
    name: 'Apollo Platform',
    health: 94,
    owner: 'Arjun S.',
    status: 'In Progress'
  })

  // Global AI Pulse State
  const [isAiThinking, setIsAiThinking] = useState(false)

  // Command + K listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setIsSearchOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex h-screen w-screen overflow-hidden animated-mesh selection:bg-indigo-500/20">
      
      {/* ══ SEARCH MODAL (CMD + K) ════════════════════════════════════════ */}
      <AnimatePresence>
        {isSearchOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSearchOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              className="relative w-full max-w-2xl overflow-hidden rounded-[32px] border border-white/10 bg-[#070814]/95 p-6 shadow-2xl backdrop-blur-2xl"
            >
              <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/5 border border-white/5 mb-6">
                <Search size={18} className="text-indigo-400" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search project kit, user stories, tasks or agents..." 
                  className="bg-transparent text-[15px] border-none outline-none text-white w-full placeholder:text-slate-500"
                  autoFocus
                />
              </div>

              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 custom-scroll">
                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Suggested Actions</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { title: "Consult PM Agent", desc: "Plan sprint roadmap", action: () => { setActiveView('nexus'); setIsSearchOpen(false); } },
                    { title: "Generate Project Kit", desc: "PRD, WBS, User Stories", action: () => { setActiveView('studio'); setIsSearchOpen(false); } },
                    { title: "Check Risk Register", desc: "View critical alerts", action: () => { setActiveView('dashboard'); setIsSearchOpen(false); } },
                    { title: "Manage Board", desc: "Organize Kanban cards", action: () => { setActiveView('board'); setIsSearchOpen(false); } },
                  ].map((item, idx) => (
                    <button 
                      key={idx} 
                      onClick={item.action}
                      className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/5 text-left transition-all"
                    >
                      <p className="text-sm font-bold text-white mb-0.5">{item.title}</p>
                      <p className="text-[11px] text-slate-500 font-medium">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ══ SIDE NAVIGATION ═════════════════════════════════════════════════ */}
      <aside className={cn(
        "relative z-50 flex flex-col border-r border-white/5 enterprise-glass transition-all duration-500 ease-in-out",
        sidebarCollapsed ? "w-[80px]" : "w-[280px]"
      )}>
        {/* Brand */}
        <div className="p-6 flex items-center gap-4">
          <div className="h-10 w-10 min-w-[40px] rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-glow-indigo">
            <Zap size={22} className="text-white fill-current" />
          </div>
          {!sidebarCollapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 overflow-hidden">
              <h1 className="text-lg font-black tracking-widest text-white leading-none">NEXUS AI</h1>
              <span className="text-[10px] text-indigo-400 font-bold tracking-[0.2em] uppercase">Delivery Agent</span>
            </motion.div>
          )}
        </div>

        {/* Project Selector - Enterprise Style */}
        <div className="px-4 mb-6">
          <button className={cn(
            "w-full flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group",
            sidebarCollapsed && "justify-center"
          )}>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
              <FolderKanban size={16} className="text-emerald-400" />
            </div>
            {!sidebarCollapsed && (
              <>
                <div className="flex-1 text-left overflow-hidden">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tighter">Current Project</p>
                  <p className="text-[13px] font-bold text-white truncate">{activeProject.name}</p>
                </div>
                <ChevronLeft size={16} className="text-slate-600 group-hover:text-slate-400 transform rotate-[-90deg]" />
              </>
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
          {VIEWS.map(view => (
            <button
              key={view.id}
              onClick={() => setActiveView(view.id)}
              className={cn(
                "nav-item w-full",
                activeView === view.id && "active",
                sidebarCollapsed && "justify-center px-0"
              )}
            >
              <div className="min-w-[20px]">{view.icon}</div>
              {!sidebarCollapsed && <span className="text-[14px] font-semibold">{view.label}</span>}
              {!sidebarCollapsed && activeView === view.id && (
                <motion.div layoutId="activeNav" className="absolute left-0 w-1 h-6 bg-indigo-500 rounded-r-full" />
              )}
            </button>
          ))}
        </nav>

        {/* User & Settings */}
        <div className="p-4 border-t border-white/5 space-y-2">
           <button className={cn("nav-item text-slate-500 hover:text-white w-full", sidebarCollapsed && "justify-center px-0")}>
             <Settings size={20} />
             {!sidebarCollapsed && <span className="text-sm font-semibold">Settings</span>}
           </button>
           <div className={cn("flex items-center gap-3 p-3 rounded-2xl bg-white/5", sidebarCollapsed && "justify-center")}>
              <div className="h-8 w-8 rounded-full bg-slate-800 border-2 border-indigo-500 flex items-center justify-center font-bold text-xs ring-2 ring-indigo-500/20">AS</div>
              {!sidebarCollapsed && (
                <div className="flex-1 overflow-hidden">
                  <p className="text-xs font-bold text-white truncate">Arjun Sharma</p>
                  <p className="text-[10px] text-slate-500 truncate">Enterprise Lead</p>
                </div>
              )}
           </div>
        </div>
      </aside>

      {/* ══ MAIN CONTENT ════════════════════════════════════════════════════ */}
      <main className="flex-1 flex flex-col min-w-0 bg-transparent relative">
        
        {/* Header Bar */}
        <header className="h-[72px] px-8 flex items-center justify-between border-b border-white/5 backdrop-blur-xl z-40">
          <div className="flex items-center gap-6">
            <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all">
              <Menu size={20} />
            </button>
            <div className="h-6 w-px bg-white/10" />
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-bold text-slate-400">{activeProject.name}</span>
              <span className="text-slate-700">/</span>
              <span className="text-[14px] font-black text-white capitalize">{activeView}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
             {/* Search */}
             <div 
               onClick={() => setIsSearchOpen(true)}
               className="hidden md:flex items-center gap-3 px-4 py-2 rounded-xl bg-white/5 border border-white/5 min-w-[300px] cursor-pointer hover:border-indigo-500/40 transition-all group"
             >
                <Search size={16} className="text-slate-500 group-hover:text-indigo-400" />
                <span className="text-[13px] text-slate-500 font-medium w-full">Command + K to search...</span>
             </div>

             <div className="h-6 w-px bg-white/10" />

             {/* AI Agent Status Group (8 Agents) */}
             <div className="flex items-center gap-3 px-4 py-2 rounded-full border border-indigo-500/20 bg-indigo-500/5">
                <div className="flex -space-x-1.5">
                  <div title="Project Manager" className="h-6 w-6 rounded-full bg-indigo-500 flex items-center justify-center border-2 border-[#03040b] text-[8px] font-black text-white cursor-help">PM</div>
                  <div title="Business Analyst" className="h-6 w-6 rounded-full bg-sky-500 flex items-center justify-center border-2 border-[#03040b] text-[8px] font-black text-white cursor-help">BA</div>
                  <div title="Scrum Master" className="h-6 w-6 rounded-full bg-emerald-500 flex items-center justify-center border-2 border-[#03040b] text-[8px] font-black text-white cursor-help">SM</div>
                  <div title="Software Architect" className="h-6 w-6 rounded-full bg-purple-500 flex items-center justify-center border-2 border-[#03040b] text-[8px] font-black text-white cursor-help">SA</div>
                  <div title="DevOps Agent" className="h-6 w-6 rounded-full bg-amber-500 flex items-center justify-center border-2 border-[#03040b] text-[8px] font-black text-white cursor-help">DO</div>
                  <div title="QA Agent" className="h-6 w-6 rounded-full bg-rose-500 flex items-center justify-center border-2 border-[#03040b] text-[8px] font-black text-white cursor-help">QA</div>
                  <div title="Risk Agent" className="h-6 w-6 rounded-full bg-orange-500 flex items-center justify-center border-2 border-[#03040b] text-[8px] font-black text-white cursor-help">RM</div>
                  <div title="Documentation Agent" className="h-6 w-6 rounded-full bg-teal-500 flex items-center justify-center border-2 border-[#03040b] text-[8px] font-black text-white cursor-help">DA</div>
                </div>
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest hidden lg:block animate-pulse">8 Agents Active</span>
             </div>

             <button className="relative p-2.5 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all">
                <Bell size={20} />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#03040b]" />
             </button>
          </div>
        </header>

        {/* View Content Rendering */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.02, y: -10 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="h-full w-full overflow-hidden"
            >
              {(() => {
                const ActiveComponent = VIEWS.find(v => v.id === activeView)?.component
                return ActiveComponent ? <ActiveComponent activeProject={activeProject} /> : null
              })()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Global AI Orb Indicator */}
      {isAiThinking && (
        <div className="fixed bottom-10 right-10 z-[100] animate-float">
          <div className="h-24 w-24 rounded-full bg-indigo-600/20 blur-3xl absolute inset-0 animate-pulse" />
          <div className="relative h-16 w-16 rounded-[24px] bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-glow-indigo border border-white/20">
             <Bot size={32} className="text-white animate-spin-slow" />
          </div>
        </div>
      )}
    </div>
  )
}
