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
  CpuIcon,
  X,
  Check,
  ChevronDown,
  Trash2,
  Clock
} from "lucide-react"
import { cn } from "./lib/utils"

// ─── VIEWS ───────────────────────────────────────────────────────────────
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

// ─── DEFAULT PROJECTS ────────────────────────────────────────────────────
const DEFAULT_PROJECTS = [
  { id: 'p1', name: 'Apollo Platform', health: 94, owner: 'Siddheshwar M.', status: 'In Progress', description: 'Next-gen cloud delivery platform', createdAt: Date.now() - 864000000 },
  { id: 'p2', name: 'Hermes Dashboard', health: 78, owner: 'Nisha K.', status: 'Planning', description: 'Real-time analytics dashboard', createdAt: Date.now() - 432000000 },
  { id: 'p3', name: 'Ares Gateway', health: 88, owner: 'Siddharth V.', status: 'Review', description: 'API gateway & auth microservice', createdAt: Date.now() - 172800000 },
]

// ─── VERSION MIGRATION ────────────────────────────────────────────────────
// Bumping version clears stale cached data (old user names, old defaults)
const STORAGE_VERSION = 'v2'
function migrateStorage() {
  if (localStorage.getItem('nexus_storage_version') !== STORAGE_VERSION) {
    // Clear all nexus_ keys to reset to fresh defaults
    Object.keys(localStorage)
      .filter(k => k.startsWith('nexus_') || k.startsWith('contributors_') || k.startsWith('insights_') || k.startsWith('board_tasks_'))
      .forEach(k => localStorage.removeItem(k))
    localStorage.setItem('nexus_storage_version', STORAGE_VERSION)
  }
}
migrateStorage()

function loadProjects() {
  try {
    const stored = localStorage.getItem('nexus_projects')
    if (stored) return JSON.parse(stored)
  } catch {}
  return DEFAULT_PROJECTS
}

function saveProjects(projects) {
  localStorage.setItem('nexus_projects', JSON.stringify(projects))
}

function loadActiveProjectId() {
  return localStorage.getItem('nexus_active_project_id') || 'p1'
}

function saveActiveProjectId(id) {
  localStorage.setItem('nexus_active_project_id', id)
}

// ─── STATUS COLOR HELPER ─────────────────────────────────────────────────
function statusColor(status) {
  switch (status) {
    case 'In Progress': return 'bg-indigo-500'
    case 'Planning': return 'bg-amber-500'
    case 'Review': return 'bg-purple-500'
    case 'Completed': return 'bg-emerald-500'
    default: return 'bg-slate-500'
  }
}

export default function App() {
  const [activeView, setActiveView] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  // ─── Mobile responsive and notification panel state ───────────────────
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)

  // ─── Multi-Project State ──────────────────────────────────────────────
  const [projects, setProjects] = useState(loadProjects)
  const [activeProjectId, setActiveProjectId] = useState(loadActiveProjectId)
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [newProject, setNewProject] = useState({ name: '', owner: '', status: 'Planning', description: '' })

  const activeProject = projects.find(p => p.id === activeProjectId) || projects[0]

  // Persist projects on change
  useEffect(() => { saveProjects(projects) }, [projects])
  useEffect(() => { saveActiveProjectId(activeProjectId) }, [activeProjectId])

  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Critical Risk Alert', desc: 'Risk Agent predicted 30% higher release risk for weekend build.', time: 'Just now', read: false, type: 'alert' },
    { id: 2, title: 'Sprint Goal Met', desc: 'PM Agent updated board: all sprint deliverables are completed.', time: '1 hour ago', read: false, type: 'success' },
    { id: 3, title: 'PRD Generated', desc: 'BA Agent generated a new PRD draft.', time: '3 hours ago', read: true, type: 'info' }
  ])

  // Update notifications dynamically when active project changes to feel interactive
  useEffect(() => {
    setNotifications([
      { id: 1, title: 'Critical Risk Alert', desc: `Risk Agent predicted 30% higher release risk for the weekend build of ${activeProject.name}.`, time: 'Just now', read: false, type: 'alert' },
      { id: 2, title: 'Sprint Goal Met', desc: `PM Agent updated board: all sprint deliverables for ${activeProject.name} are completed.`, time: '1 hour ago', read: false, type: 'success' },
      { id: 3, title: 'PRD Generated', desc: `BA Agent generated a new PRD draft for ${activeProject.name}.`, time: '3 hours ago', read: true, type: 'info' }
    ])
  }, [activeProjectId, activeProject.name])

  // Global AI Pulse State
  const [isAiThinking, setIsAiThinking] = useState(false)

  // Command + K listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setIsSearchOpen(prev => !prev)
      }
      if (e.key === 'Escape') {
        setIsProjectDropdownOpen(false)
        setIsCreateModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // ─── Project Actions ──────────────────────────────────────────────────
  const switchProject = (projectId) => {
    setActiveProjectId(projectId)
    setIsProjectDropdownOpen(false)
  }

  const createProject = () => {
    if (!newProject.name.trim()) return
    const project = {
      id: 'p_' + Math.random().toString(36).substring(2, 9),
      name: newProject.name.trim(),
      owner: newProject.owner.trim() || 'Unknown',
      status: newProject.status,
      health: Math.floor(Math.random() * 20) + 75,
      description: newProject.description.trim(),
      createdAt: Date.now(),
    }
    setProjects(prev => [...prev, project])
    setActiveProjectId(project.id)
    setNewProject({ name: '', owner: '', status: 'Planning', description: '' })
    setIsCreateModalOpen(false)
    setIsProjectDropdownOpen(false)
  }

  const deleteProject = (projectId) => {
    if (projects.length <= 1) return
    setProjects(prev => prev.filter(p => p.id !== projectId))
    if (activeProjectId === projectId) {
      const remaining = projects.filter(p => p.id !== projectId)
      setActiveProjectId(remaining[0]?.id || 'p1')
    }
  }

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

      {/* ══ CREATE PROJECT MODAL ══════════════════════════════════════════ */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-lg"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-lg overflow-hidden rounded-[32px] border border-white/10 bg-[#070814]/95 shadow-2xl backdrop-blur-2xl"
            >
              {/* Modal Header */}
              <div className="p-6 pb-0 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-glow-indigo">
                    <Plus size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white">Create New Project</h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Initialize Delivery Workspace</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="h-8 w-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5">
                {/* Project Name */}
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Project Name *</label>
                  <input
                    type="text"
                    value={newProject.name}
                    onChange={(e) => setNewProject(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Athena Security Platform"
                    className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-600 outline-none focus:border-indigo-500/50 transition-all"
                    autoFocus
                  />
                </div>

                {/* Owner */}
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Project Owner</label>
                  <input
                    type="text"
                    value={newProject.owner}
                    onChange={(e) => setNewProject(prev => ({ ...prev, owner: e.target.value }))}
                    placeholder="e.g. Siddheshwar Mane"
                    className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-600 outline-none focus:border-indigo-500/50 transition-all"
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Status</label>
                  <div className="flex gap-2">
                    {['Planning', 'In Progress', 'Review', 'Completed'].map(s => (
                      <button
                        key={s}
                        onClick={() => setNewProject(prev => ({ ...prev, status: s }))}
                        className={cn(
                          "px-3 py-2 rounded-xl text-[11px] font-bold border transition-all",
                          newProject.status === s
                            ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-400"
                            : "border-white/5 bg-white/[0.02] text-slate-500 hover:text-slate-300"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Description</label>
                  <textarea
                    value={newProject.description}
                    onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Brief project description..."
                    rows={3}
                    className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-600 outline-none focus:border-indigo-500/50 transition-all resize-none"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setIsCreateModalOpen(false)}
                    className="flex-1 py-3 rounded-2xl bg-white/5 border border-white/5 text-sm font-bold text-slate-400 hover:text-white transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={createProject}
                    disabled={!newProject.name.trim()}
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 text-sm font-black text-white shadow-glow-indigo transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <Zap size={16} className="fill-current" /> Create Project
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Sidebar backdrop */}
      <AnimatePresence>
        {isMobileSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md md:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ══ SIDE NAVIGATION ═════════════════════════════════════════════════ */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/5 enterprise-glass transition-all duration-500 ease-in-out md:relative md:translate-x-0",
        sidebarCollapsed ? "w-[80px]" : "w-[280px]",
        isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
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

        {/* Project Selector - Enterprise Dropdown */}
        <div className="px-4 mb-6 relative">
          <button 
            onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
            className={cn(
              "w-full flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group",
              sidebarCollapsed && "justify-center",
              isProjectDropdownOpen && "border-indigo-500/30 bg-white/10"
            )}
          >
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
              <FolderKanban size={16} className="text-emerald-400" />
            </div>
            {!sidebarCollapsed && (
              <>
                <div className="flex-1 text-left overflow-hidden">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tighter">Current Project</p>
                  <p className="text-[13px] font-bold text-white truncate">{activeProject.name}</p>
                </div>
                <ChevronDown size={16} className={cn("text-slate-600 group-hover:text-slate-400 transition-transform", isProjectDropdownOpen && "rotate-180")} />
              </>
            )}
          </button>

          {/* Project Dropdown */}
          <AnimatePresence>
            {isProjectDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "absolute z-[60] rounded-2xl border border-white/10 bg-[#070814]/98 backdrop-blur-2xl shadow-2xl p-2 max-h-[400px] overflow-y-auto custom-scroll",
                  sidebarCollapsed ? "left-[90px] top-0 w-[240px]" : "left-4 right-4 top-[calc(100%+6px)]"
                )}
              >
                {/* Project History Label */}
                <div className="px-3 py-2 flex items-center justify-between">
                  <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Project History</span>
                  <span className="text-[9px] font-black text-indigo-400 uppercase">{projects.length} projects</span>
                </div>

                {/* Project List */}
                {projects.map(project => (
                  <div
                    key={project.id}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all group/item",
                      project.id === activeProjectId 
                        ? "bg-indigo-500/10 border border-indigo-500/20" 
                        : "hover:bg-white/5 border border-transparent"
                    )}
                  >
                    <button
                      onClick={() => switchProject(project.id)}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left"
                    >
                      <div className="relative flex-shrink-0">
                        <div className={cn("h-2 w-2 rounded-full", statusColor(project.status))} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-bold text-white truncate">{project.name}</p>
                        <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">{project.owner} · {project.status}</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-[10px] font-black text-emerald-400">{project.health}%</span>
                      </div>
                    </button>
                    {projects.length > 1 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteProject(project.id); }}
                        className="opacity-0 group-hover/item:opacity-100 h-6 w-6 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white flex items-center justify-center transition-all flex-shrink-0"
                      >
                        <Trash2 size={10} />
                      </button>
                    )}
                  </div>
                ))}

                {/* Create New Project Button */}
                <button
                  onClick={() => { setIsCreateModalOpen(true); setIsProjectDropdownOpen(false); }}
                  className="w-full mt-2 p-3 rounded-xl border-2 border-dashed border-white/10 hover:border-indigo-500/30 text-slate-500 hover:text-indigo-400 transition-all flex items-center justify-center gap-2 group/create"
                >
                  <Plus size={14} className="group-hover/create:scale-110 transition-transform" />
                  <span className="text-[11px] font-bold">Create New Project</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <motion.nav 
          initial="hidden"
          animate="show"
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: {
                staggerChildren: 0.08
              }
            }
          }}
          className="flex-1 px-4 space-y-2 overflow-y-auto"
        >
          {VIEWS.map(view => (
            <motion.button
              key={view.id}
              variants={{
                hidden: { opacity: 0, x: -15 },
                show: { opacity: 1, x: 0 }
              }}
              onClick={() => {
                setActiveView(view.id);
                setIsMobileSidebarOpen(false); // Close mobile menu when clicked
              }}
              className={cn(
                "nav-item w-full relative",
                activeView === view.id && "active",
                sidebarCollapsed && "justify-center px-0"
              )}
            >
              <div className="min-w-[20px]">{view.icon}</div>
              {!sidebarCollapsed && <span className="text-[14px] font-semibold">{view.label}</span>}
              {!sidebarCollapsed && activeView === view.id && (
                <motion.div layoutId="activeNav" className="absolute left-0 w-1 h-6 bg-indigo-500 rounded-r-full" />
              )}
            </motion.button>
          ))}
        </motion.nav>

        {/* User & Settings */}
        <div className="p-4 border-t border-white/5 space-y-2">
           <button className={cn("nav-item text-slate-500 hover:text-white w-full", sidebarCollapsed && "justify-center px-0")}>
             <Settings size={20} />
             {!sidebarCollapsed && <span className="text-sm font-semibold">Settings</span>}
           </button>
           <div className={cn("flex items-center gap-3 p-3 rounded-2xl bg-white/5", sidebarCollapsed && "justify-center")}>
              <div className="h-8 w-8 rounded-full bg-slate-800 border-2 border-indigo-500 flex items-center justify-center font-bold text-xs ring-2 ring-indigo-500/20">SM</div>
              {!sidebarCollapsed && (
                <div className="flex-1 overflow-hidden">
                  <p className="text-xs font-bold text-white truncate">Siddheshwar Mane</p>
                  <p className="text-[10px] text-slate-500 truncate">Enterprise Lead</p>
                </div>
              )}
           </div>
        </div>
      </aside>

      {/* ══ MAIN CONTENT ════════════════════════════════════════════════════ */}
      <main className="flex-1 flex flex-col min-w-0 bg-transparent relative">
        
        {/* Header Bar */}
        <header className="h-[72px] px-4 md:px-8 flex items-center justify-between border-b border-white/5 backdrop-blur-xl z-40">
          <div className="flex items-center gap-4 md:gap-6">
            <button 
              onClick={() => {
                if (window.innerWidth < 768) {
                  setIsMobileSidebarOpen(!isMobileSidebarOpen)
                } else {
                  setSidebarCollapsed(!sidebarCollapsed)
                }
              }} 
              className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all"
            >
              <Menu size={20} />
            </button>
            <div className="h-6 w-px bg-white/10" />
            
            {/* Animated Breadcrumb with View Icon */}
            <div className="flex items-center gap-2 text-xs md:text-sm">
              <span className="text-slate-400 font-bold hidden sm:inline-block max-w-[120px] truncate">{activeProject.name}</span>
              <span className="text-slate-700 hidden sm:inline-block">/</span>
              <AnimatePresence mode="wait">
                <motion.div 
                  key={activeView}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center gap-1.5 bg-indigo-500/10 px-2.5 py-1 rounded-xl border border-indigo-500/20 text-indigo-400 font-black uppercase tracking-widest text-[11px]"
                >
                  {VIEWS.find(v => v.id === activeView)?.icon}
                  <span>{activeView}</span>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-4">
             {/* Search */}
             <div 
               onClick={() => setIsSearchOpen(true)}
               className="hidden md:flex items-center justify-between px-4 py-2 rounded-xl bg-white/5 border border-white/5 min-w-[280px] cursor-pointer hover:border-indigo-500/40 transition-all group"
             >
                <div className="flex items-center gap-3">
                  <Search size={16} className="text-slate-500 group-hover:text-indigo-400" />
                  <span className="text-[13px] text-slate-500 font-medium">Search workspace...</span>
                </div>
                <kbd className="text-[10px] font-black text-slate-500 px-1.5 py-0.5 rounded bg-white/5 border border-white/5 group-hover:border-indigo-500/20 group-hover:text-indigo-400 transition-colors uppercase">
                  {typeof window !== 'undefined' && navigator.userAgent.includes('Mac') ? '⌘K' : 'Ctrl K'}
                </kbd>
             </div>

             <div className="h-6 w-px bg-white/10 hidden md:block" />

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

             <button 
               onClick={() => setIsNotificationOpen(!isNotificationOpen)}
               className="relative p-2.5 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all"
             >
                <Bell size={20} />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#03040b] animate-pulse" />
                )}
             </button>
          </div>
        </header>

        {/* View Content Rendering */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView + '-' + activeProjectId}
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.02, y: -10 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="h-full w-full overflow-hidden"
            >
              {(() => {
                switch (activeView) {
                  case 'dashboard':
                    return (
                      <DashboardView 
                        activeProject={activeProject} 
                        projects={projects}
                        setActiveProjectId={switchProject}
                        openCreateModal={() => setIsCreateModalOpen(true)}
                        deleteProject={deleteProject}
                      />
                    )
                  case 'board':
                    return <BoardView activeProject={activeProject} />
                  case 'studio':
                    return <StudioView activeProject={activeProject} />
                  case 'nexus':
                    return <NexusView activeProject={activeProject} />
                  default:
                    return null
                }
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

      {/* Close dropdown when clicking outside */}
      {isProjectDropdownOpen && (
        <div className="fixed inset-0 z-[49]" onClick={() => setIsProjectDropdownOpen(false)} />
      )}

      {/* Notification Drawer */}
      <AnimatePresence>
        {isNotificationOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm" 
              onClick={() => setIsNotificationOpen(false)}
            />
            
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: 'spring', damping: 26, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-[380px] z-[90] bg-[#070814]/98 border-l border-white/5 p-6 shadow-2xl backdrop-blur-xl flex flex-col"
            >
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <Bell size={18} className="text-indigo-400" />
                  <h3 className="text-sm font-black text-white uppercase tracking-widest">Notifications</h3>
                </div>
                <button 
                  onClick={() => setIsNotificationOpen(false)}
                  className="h-8 w-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all"
                >
                  <X size={16} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scroll">
                {notifications.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                    <Bell size={32} className="text-slate-700 mb-3" />
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">All caught up!</p>
                    <p className="text-[11px] text-slate-600 mt-1">No new alerts for this workspace.</p>
                  </div>
                ) : (
                  notifications.map(n => (
                    <div 
                      key={n.id} 
                      className={cn(
                        "p-4 rounded-2xl border transition-all relative overflow-hidden",
                        n.read ? "bg-white/[0.01] border-white/5 text-slate-400" : "bg-white/[0.03] border-indigo-500/20 text-slate-200"
                      )}
                    >
                      <div className="flex justify-between items-start gap-2 mb-1.5">
                        <p className={cn("text-xs font-black uppercase tracking-wide", n.type === 'alert' ? 'text-rose-400' : n.type === 'success' ? 'text-emerald-400' : 'text-indigo-400')}>{n.title}</p>
                        <span className="text-[9px] text-slate-500 font-bold uppercase">{n.time}</span>
                      </div>
                      <p className="text-[12px] font-medium leading-relaxed text-slate-400">{n.desc}</p>
                      {!n.read && (
                        <button 
                          onClick={() => setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, read: true } : item))}
                          className="mt-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest hover:text-indigo-300 transition-colors"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
              
              {notifications.length > 0 && (
                <button 
                  onClick={() => setNotifications([])}
                  className="mt-4 py-3 rounded-xl border border-dashed border-white/10 text-[10px] font-black uppercase tracking-wider text-slate-500 hover:text-rose-400 hover:border-rose-500/20 transition-all text-center"
                >
                  Clear All
                </button>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
