import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Zap, 
  ShieldAlert,
  BarChart3,
  PieChart as PieIcon,
  Users,
  Calendar,
  Layers,
  Sparkles,
  Plus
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
  Cell,
  PieChart,
  Pie
} from 'recharts'
import { cn } from "../lib/utils"
import { callGeminiAPI } from "../api/gemini"

const STATS = [
  { label: 'Project Health', value: '94%', icon: <ShieldAlert size={20} />, color: 'text-emerald-400', trend: '+2.4%', sparkline: [{ val: 88 }, { val: 90 }, { val: 89 }, { val: 92 }, { val: 94 }] },
  { label: 'Delivery ROI', value: '$240k', icon: <TrendingUp size={20} />, color: 'text-indigo-400', trend: '+12%', sparkline: [{ val: 120 }, { val: 150 }, { val: 190 }, { val: 210 }, { val: 240 }] },
  { label: 'Team Velocity', value: '62 pts', icon: <Zap size={20} />, color: 'text-amber-400', trend: '+5.1%', sparkline: [{ val: 45 }, { val: 55 }, { val: 50 }, { val: 58 }, { val: 62 }] },
  { label: 'Active Risks', value: '3 High', icon: <AlertCircle size={20} />, color: 'text-rose-400', trend: '-20%', sparkline: [{ val: 6 }, { val: 5 }, { val: 4 }, { val: 4 }, { val: 3 }] },
]

function AnimatedCounter({ value }) {
  const [displayVal, setDisplayVal] = useState("0")
  
  useEffect(() => {
    const numStr = value.replace(/[^0-9.]/g, '')
    const prefix = value.match(/^\D+/)?.[0] || ''
    const suffix = value.match(/\D+$/)?.[0] || ''
    
    if (!numStr) {
      setDisplayVal(value)
      return
    }
    
    const target = parseFloat(numStr)
    let start = 0
    const duration = 1200 // ms
    const steps = 40
    const stepTime = duration / steps
    const increment = target / steps
    
    const timer = setInterval(() => {
      start += increment
      if (start >= target) {
        clearInterval(timer)
        setDisplayVal(value)
      } else {
        const formatted = Number.isInteger(target) ? Math.floor(start) : start.toFixed(1)
        setDisplayVal(`${prefix}${formatted}${suffix}`)
      }
    }, stepTime)
    
    return () => clearInterval(timer)
  }, [value])
  
  return <span>{displayVal}</span>
}

const PERFORMANCE_DATA = [
  { name: 'Sprint 1', velocity: 45, confidence: 80 },
  { name: 'Sprint 2', velocity: 52, confidence: 85 },
  { name: 'Sprint 3', velocity: 48, confidence: 75 },
  { name: 'Sprint 4', velocity: 61, confidence: 92 },
  { name: 'Sprint 5', velocity: 55, confidence: 88 },
  { name: 'Sprint 6', velocity: 68, confidence: 95 },
]

const VELOCITY_DATA = [
  { name: 'Sprint 1', planned: 40, delivered: 42 },
  { name: 'Sprint 2', planned: 45, delivered: 48 },
  { name: 'Sprint 3', planned: 50, delivered: 47 },
  { name: 'Sprint 4', planned: 55, delivered: 58 },
  { name: 'Sprint 5', planned: 60, delivered: 55 },
  { name: 'Sprint 6', planned: 65, delivered: 68 },
]

const RISK_DATA = [
  { name: 'Sprint 1', score: 35 },
  { name: 'Sprint 2', score: 42 },
  { name: 'Sprint 3', score: 55 },
  { name: 'Sprint 4', score: 30 },
  { name: 'Sprint 5', score: 28 },
  { name: 'Sprint 6', score: 15 },
]

const BUDGET_DATA = [
  { name: 'Engineering', value: 120000, fill: '#6366f1' },
  { name: 'Product/Design', value: 45000, fill: '#38bdf8' },
  { name: 'Cloud/Infrastructure', value: 50000, fill: '#10b981' },
  { name: 'Licensing/Tools', value: 25000, fill: '#f59e0b' },
]

export default function DashboardView({ activeProject, projects, setActiveProjectId, openCreateModal }) {
  const [activeTab, setActiveTab] = useState('performance')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  
  const [contributors, setContributors] = useState(() => {
    try {
      const stored = localStorage.getItem(`contributors_${activeProject?.id}`)
      if (stored) return JSON.parse(stored)
    } catch {}
    return [
      { name: 'Siddheshwar Mane', role: 'Enterprise Lead', initials: 'SM' },
      { name: 'Siddharth V.', role: 'Tech Lead', initials: 'SV' },
      { name: 'Nisha K.', role: 'UX Designer', initials: 'NK' },
      { name: 'Rahul M.', role: 'QA Lead', initials: 'RM' },
    ]
  })

  const [insights, setInsights] = useState(() => {
    try {
      const stored = localStorage.getItem(`insights_${activeProject?.id}`)
      if (stored) return JSON.parse(stored)
    } catch {}
    return [
      { title: 'Bottleneck Detected', msg: 'Developer velocity slowed in Sprint 5 due to API delays.', type: 'alert' },
      { title: 'Risk Predicted', msg: 'Deployment risk is 30% higher for the weekend release.', type: 'warning' },
      { title: 'Optimization', msg: 'Reallocating QA to Sprint 6 will increase delivery confidence by 12%.', type: 'info' },
    ]
  })

  useEffect(() => {
    localStorage.setItem(`contributors_${activeProject?.id}`, JSON.stringify(contributors))
  }, [contributors, activeProject?.id])

  useEffect(() => {
    localStorage.setItem(`insights_${activeProject?.id}`, JSON.stringify(insights))
  }, [insights, activeProject?.id])

  const runFullAnalysis = async () => {
    setIsAnalyzing(true)
    try {
      const prompt = `Analyze this project dashboard status for project "${activeProject.name}":
Project Health: 94%, ROI: $240k, Velocity: 62 pts, Active Risks: 3.
Generate 3 fresh, high-value strategic recommendations or project insights.
Make them concise, realistic, and highly professional. Format each insight as:
[ALERT|WARNING|INFO]: Title - Recommendation details.
Separate them by newlines.`

      const response = await callGeminiAPI(prompt, "You are a senior delivery director and PM analyst.")
      
      const parsed = response.split('\n')
        .map(line => line.trim())
        .filter(line => line.includes(':'))
        .map(line => {
          const firstColon = line.indexOf(':')
          const typePart = line.substring(0, firstColon).replace(/[^A-Za-z]/g, '').toLowerCase()
          const contentPart = line.substring(firstColon + 1).trim()
          
          let title = 'AI Recommendation'
          let msg = contentPart
          if (contentPart.includes(' - ')) {
            const split = contentPart.split(' - ')
            title = split[0]
            msg = split.slice(1).join(' - ')
          }
          
          let type = 'info'
          if (typePart.includes('alert') || typePart.includes('error')) type = 'alert'
          else if (typePart.includes('warning')) type = 'warning'
          
          return { title, msg, type }
        })

      if (parsed.length > 0) {
        setInsights(parsed)
      } else {
        setInsights([
          { title: 'Resource Realignment', msg: 'Leverage free tier services to offset current cloud overages.', type: 'info' },
          { title: 'Sprint Commitments', msg: 'Sprint 7 velocity targeted at 65pts based on current momentum.', type: 'info' },
          { title: 'Mitigation Plan Active', msg: 'Risk register updated with response strategies for API integration bottleneck.', type: 'warning' },
        ])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const addContributor = () => {
    const names = ['John D.', 'Sarah L.', 'Kenji T.', 'Emily B.', 'Carlos R.']
    const roles = ['DevOps Engineer', 'Frontend Dev', 'Backend Dev', 'Scrum Master', 'Product Owner']
    const randomIdx = Math.floor(Math.random() * names.length)
    const name = names[randomIdx]
    const role = roles[randomIdx]
    const initials = name.split(' ').map(n => n[0]).join('')
    
    if (!contributors.some(c => c.name === name)) {
      setContributors(prev => [...prev, { name, role, initials }])
    }
  }

  return (
    <div className="h-full overflow-y-auto p-8 custom-scroll">
      
      {/* ══ WELCOME BANNER ══════════════════════════════════════════════════ */}
      <div className="p-8 rounded-[40px] bg-gradient-to-br from-indigo-950/40 via-violet-950/20 to-transparent border border-white/5 mb-10 relative overflow-hidden group">
         <div className="absolute -right-10 -top-10 h-40 w-40 bg-indigo-500/10 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-700" />
         <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
           <div>
             <h1 className="text-3xl font-black text-white tracking-tight mb-2">
               {(() => {
                 const hour = new Date().getHours()
                 if (hour < 12) return 'Good Morning'
                 if (hour < 18) return 'Good Afternoon'
                 return 'Good Evening'
               })()}, <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">Siddheshwar Mane</span>
             </h1>
             <p className="text-sm text-slate-400 font-medium max-w-xl font-sans">
               {activeProject.name} is currently running at <span className="text-emerald-400 font-bold">{activeProject.health}% health</span>. 
               All delivery pipelines are optimal, with 8 active neural agents monitoring sprint execution.
             </p>
           </div>
           
           <div className="flex gap-4 p-3 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-md self-start md:self-auto">
             <div className="text-left px-3 border-r border-white/10">
               <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Workspace Status</p>
               <p className="text-sm font-black text-white">{activeProject.status}</p>
             </div>
             <div className="text-left px-3">
               <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Lead Owner</p>
               <p className="text-sm font-black text-white">{activeProject.owner}</p>
             </div>
           </div>
         </div>
      </div>
      
      {/* ══ EXECUTIVE OVERVIEW ══════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {STATS.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 rounded-[32px] enterprise-glass border border-white/5 hover:border-indigo-500/30 transition-all duration-300 relative overflow-hidden group cursor-default"
          >
            <div className={cn(
              "mb-4 h-12 w-12 rounded-2xl flex items-center justify-center shadow-inner transition-transform group-hover:scale-110",
              stat.color.includes('emerald') ? 'bg-emerald-500/10 text-emerald-400' :
              stat.color.includes('indigo') ? 'bg-indigo-500/10 text-indigo-400' :
              stat.color.includes('amber') ? 'bg-amber-500/10 text-amber-400' :
              'bg-rose-500/10 text-rose-400'
            )}>
              {stat.icon}
            </div>
            
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">{stat.label}</p>
            
            <div className="flex items-center justify-between mt-2">
              <div>
                <h3 className="text-2xl font-black text-white">
                  <AnimatedCounter value={stat.value} />
                </h3>
                <span className={cn("text-[10px] font-bold", stat.trend.includes('+') ? 'text-emerald-400' : 'text-rose-400')}>
                  {stat.trend}
                </span>
              </div>
              
              <div className="h-8 w-20">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stat.sparkline}>
                    <Area 
                      type="monotone" 
                      dataKey="val" 
                      stroke={stat.color.includes('emerald') ? '#10b981' : stat.color.includes('indigo') ? '#6366f1' : stat.color.includes('amber') ? '#f59e0b' : '#f43f5e'} 
                      fill={stat.color.includes('emerald') ? 'rgba(16, 185, 129, 0.05)' : stat.color.includes('indigo') ? 'rgba(99, 102, 241, 0.05)' : stat.color.includes('amber') ? 'rgba(245, 158, 11, 0.05)' : 'rgba(244, 63, 94, 0.05)'} 
                      strokeWidth={1.5} 
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      
      {/* ══ ANALYTICS GRID ══════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mb-10">
        
        {/* Main Chart Card */}
        <div className="xl:col-span-2 p-8 rounded-[40px] enterprise-glass border border-white/5 overflow-hidden">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <div>
                <h3 className="text-xl font-black text-white tracking-tight">Delivery Performance</h3>
                <p className="text-sm text-slate-500 font-medium font-sans">System Intelligence Forecast: <span className="text-indigo-400">High Confidence</span></p>
              </div>
              
              {/* Tab Selector */}
              <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/5 self-start">
                {[
                  { id: 'performance', label: 'Delivery' },
                  { id: 'velocity',    label: 'Velocity' },
                  { id: 'risks',       label: 'Risk' },
                  { id: 'budget',      label: 'Budget' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all",
                      activeTab === tab.id ? "bg-indigo-500 text-white shadow-glow-indigo" : "text-slate-400 hover:text-slate-200"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
           </div>
           
           <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {activeTab === 'performance' ? (
                  <AreaChart data={PERFORMANCE_DATA}>
                    <defs>
                      <linearGradient id="colorVelocity" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorConfidence" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ dy: 10, fill: '#64748b', fontSize: 10 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(3, 4, 11, 0.95)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff' }}
                      itemStyle={{ color: '#818cf8' }}
                    />
                    <Area type="monotone" name="Velocity" dataKey="velocity" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorVelocity)" />
                    <Area type="monotone" name="Confidence %" dataKey="confidence" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorConfidence)" />
                  </AreaChart>
                ) : activeTab === 'velocity' ? (
                  <BarChart data={VELOCITY_DATA}>
                    <defs>
                      <linearGradient id="colorDelivered" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={1}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.8}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ dy: 10, fill: '#64748b', fontSize: 10 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(3, 4, 11, 0.95)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff' }}
                    />
                    <Bar name="Planned" dataKey="planned" fill="rgba(255,255,255,0.08)" radius={[6, 6, 0, 0]} />
                    <Bar name="Delivered" dataKey="delivered" fill="url(#colorDelivered)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                ) : activeTab === 'risks' ? (
                  <AreaChart data={RISK_DATA}>
                    <defs>
                      <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ dy: 10, fill: '#64748b', fontSize: 10 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(3, 4, 11, 0.95)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff' }}
                    />
                    <Area type="monotone" name="Risk Score" dataKey="score" stroke="#f43f5e" strokeWidth={4} fillOpacity={1} fill="url(#colorRisk)" />
                  </AreaChart>
                ) : (
                  <PieChart>
                    <Pie
                      data={BUDGET_DATA}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {BUDGET_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(3, 4, 11, 0.95)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff' }}
                      formatter={(value) => `$${value.toLocaleString()}`}
                    />
                  </PieChart>
                )}
              </ResponsiveContainer>
           </div>
        </div>
 
        {/* Intelligence Sidepanel */}
        <div className="p-8 rounded-[40px] enterprise-glass border border-white/5 flex flex-col justify-between">
           <div>
             <div className="flex items-center gap-3 mb-8">
                <div className="h-10 w-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                  <Sparkles size={18} className="text-indigo-400 animate-pulse" />
                </div>
                <h3 className="text-lg font-black text-white">AI Insights</h3>
             </div>
 
             {isAnalyzing ? (
               <div className="space-y-4 py-12 flex flex-col items-center justify-center">
                 <div className="h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                 <p className="text-[10px] text-indigo-400 font-black uppercase tracking-widest animate-pulse">Running Neural Analysis...</p>
               </div>
             ) : (
               <div className="space-y-5">
                  {insights.map((insight, idx) => (
                    <div key={idx} className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 relative overflow-hidden group hover:bg-white/[0.04] transition-all duration-300">
                      <div className={cn(
                        "absolute left-0 top-0 bottom-0 w-1",
                        insight.type === 'alert' ? 'bg-rose-500' : insight.type === 'warning' ? 'bg-amber-500' : 'bg-indigo-500'
                      )} />
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h4 className="text-[14px] font-bold text-white leading-snug">{insight.title}</h4>
                        <span className={cn(
                          "px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider scale-90",
                          insight.type === 'alert' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                          insight.type === 'warning' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        )}>
                          {insight.type}
                        </span>
                      </div>
                      <p className="text-[12px] text-slate-400 leading-relaxed font-medium mt-1 font-sans">{insight.msg}</p>
                      
                      <div className="mt-3 pt-3 border-t border-white/5 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <button className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-[9px] font-black text-slate-300 uppercase tracking-widest transition-colors">
                          Investigate
                        </button>
                        <button 
                          onClick={() => setInsights(prev => prev.filter((_, i) => i !== idx))}
                          className="px-2.5 py-1 rounded hover:bg-rose-500/10 text-[9px] font-black text-slate-500 hover:text-rose-400 uppercase tracking-widest transition-colors"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))}
               </div>
             )}
           </div>
 
           <button 
             onClick={runFullAnalysis}
             disabled={isAnalyzing}
             className="mt-8 w-full py-4 rounded-2xl bg-white/5 border border-white/5 text-sm font-bold text-slate-300 hover:text-white hover:bg-white/10 transition-all flex items-center justify-center gap-2"
           >
             <Zap size={16} className={cn(isAnalyzing && "animate-spin")} /> 
             {isAnalyzing ? "Analyzing Sprint Data..." : "Run Full Analysis"}
           </button>
        </div>
 
      </div>

      {/* ══ ACTIVE WORKSPACES & PROJECTS ════════════════════════════════════ */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">Active Workspaces & Projects</h3>
            <p className="text-sm text-slate-500 font-medium font-sans">Select a project to switch your neural environment</p>
          </div>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs transition-all shadow-glow-indigo hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus size={14} /> New Project
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {projects && projects.map((p) => {
            const isActive = p.id === activeProject.id;
            return (
              <div
                key={p.id}
                onClick={() => setActiveProjectId(p.id)}
                className={cn(
                  "p-6 rounded-[32px] border transition-all duration-300 relative overflow-hidden group cursor-pointer flex flex-col justify-between min-h-[160px]",
                  isActive 
                    ? "bg-indigo-500/10 border-indigo-500/40 shadow-glow-indigo" 
                    : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
                )}
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <span className={cn(
                      "px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider",
                      p.status === 'In Progress' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                      p.status === 'Planning' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      p.status === 'Review' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                      'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    )}>
                      {p.status}
                    </span>
                    <span className="text-xs font-black text-emerald-400">{p.health}% Health</span>
                  </div>
                  <h4 className="text-base font-black text-white group-hover:text-indigo-400 transition-colors truncate">{p.name}</h4>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 font-medium font-sans">{p.description || "No description provided."}</p>
                </div>

                <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Owner: {p.owner}</span>
                  {isActive ? (
                    <span className="flex items-center gap-1 text-[10px] text-indigo-400 font-black uppercase tracking-widest">
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-ping" /> Active
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-600 font-black tracking-widest group-hover:text-slate-400 transition-colors uppercase">Switch</span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add Project Card */}
          <div
            onClick={openCreateModal}
            className="p-6 rounded-[32px] border-2 border-dashed border-white/10 hover:border-indigo-500/30 bg-transparent transition-all duration-300 flex flex-col items-center justify-center gap-3 cursor-pointer group min-h-[160px]"
          >
            <div className="h-10 w-10 rounded-2xl bg-white/5 flex items-center justify-center text-slate-500 group-hover:text-indigo-400 group-hover:scale-110 transition-all">
              <Plus size={20} />
            </div>
            <span className="text-xs font-black text-slate-500 group-hover:text-indigo-400 transition-colors uppercase tracking-widest">Initialize New Project</span>
          </div>
        </div>
      </div>
 
      {/* ══ TEAM ACTIVITY & CONTRIBUTORS ════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <div className="p-8 rounded-[40px] enterprise-glass border border-white/5">
            <h3 className="text-xl font-black text-white tracking-tight mb-8 flex items-center gap-3">
              <Clock size={20} className="text-slate-500" /> Activity Feed
            </h3>
            <div className="space-y-6">
               {[
                 { user: 'Siddheshwar Mane', action: 'merged PR #243 into', target: 'staging', time: 'Just now' },
                 { user: 'Siddheshwar Mane', action: 'approved architectural schema for', target: 'API Gateway', time: '5 hours ago' },
                 { user: 'Nisha K.', action: 'published wireframes design asset for', target: 'Dashboard UI', time: '1 day ago' },
               ].map((feed, i) => {
                 const avatarGradients = [
                   'from-indigo-500 to-purple-600',
                   'from-sky-400 to-blue-500',
                   'from-emerald-400 to-teal-500',
                   'from-amber-400 to-orange-500'
                 ]
                 return (
                   <div key={i} className="flex gap-4 group cursor-default p-2 rounded-2xl hover:bg-white/[0.01] transition-all duration-300">
                      <div className={cn(
                        "h-10 w-10 rounded-full bg-gradient-to-br shadow-xl flex-shrink-0 flex items-center justify-center font-bold text-xs text-white",
                        avatarGradients[i % avatarGradients.length]
                      )}>
                        {feed.user.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] text-slate-300 font-medium">
                          <span className="font-bold text-white">{feed.user}</span> {feed.action} <span className="text-indigo-400 font-bold">{feed.target}</span>
                        </p>
                        <p className="text-[10px] text-slate-500 font-black uppercase mt-1">{feed.time}</p>
                      </div>
                   </div>
                 )
               })}
            </div>
         </div>
 
         <div className="p-8 rounded-[40px] enterprise-glass border border-white/5">
            <h3 className="text-xl font-black text-white tracking-tight mb-8 flex items-center gap-3">
              <Users size={20} className="text-slate-500" /> Key Contributors
            </h3>
            <div className="flex flex-wrap gap-4 items-center">
               {contributors.map((c, i) => {
                 const ringColors = ['border-emerald-500', 'border-amber-500', 'border-slate-500', 'border-emerald-500']
                 const dotColors = ['bg-emerald-500', 'bg-amber-500', 'bg-slate-500', 'bg-emerald-500']
                 return (
                   <div key={i} className="group relative">
                      <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 flex items-center justify-center text-lg font-bold text-slate-300 transition-all duration-300 hover:scale-110 hover:border-indigo-500/50 cursor-pointer shadow-md">
                        {c.initials}
                      </div>
                      <div className={cn("absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#03040b]", dotColors[i % dotColors.length])} />
                      
                      {/* CSS Tooltip */}
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 px-3 py-1.5 bg-[#070814]/95 border border-white/10 rounded-xl shadow-2xl text-[10px] text-white opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 whitespace-nowrap z-50">
                        <p className="font-bold">{c.name}</p>
                        <p className="text-slate-500 text-[9px] font-medium">{c.role}</p>
                      </div>
                   </div>
                 )
               })}
               <button 
                 onClick={addContributor}
                 className="h-14 w-14 rounded-2xl border border-dashed border-white/20 hover:border-indigo-500/50 flex items-center justify-center text-slate-500 hover:text-white transition-all active:scale-95"
               >
                  <Plus size={24} />
               </button>
            </div>
         </div>
      </div>
 
    </div>
  )
}
