import { useState } from "react"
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
  { label: 'Project Health', value: '94%', icon: <ShieldAlert size={20} />, color: 'text-emerald-400', trend: '+2.4%' },
  { label: 'Delivery ROI', value: '$240k', icon: <TrendingUp size={20} />, color: 'text-indigo-400', trend: '+12%' },
  { label: 'Team Velocity', value: '62 pts', icon: <Zap size={20} />, color: 'text-amber-400', trend: '+5.1%' },
  { label: 'Active Risks', value: '3 High', icon: <AlertCircle size={20} />, color: 'text-rose-400', trend: '-20%' },
]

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

export default function DashboardView({ activeProject }) {
  const [activeTab, setActiveTab] = useState('performance')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [contributors, setContributors] = useState([
    { name: 'Arjun Sharma', role: 'Enterprise Lead', initials: 'AS' },
    { name: 'Siddharth V.', role: 'Tech Lead', initials: 'SV' },
    { name: 'Nisha K.', role: 'UX Designer', initials: 'NK' },
    { name: 'Rahul M.', role: 'QA Lead', initials: 'RM' },
  ])
  const [insights, setInsights] = useState([
    { title: 'Bottleneck Detected', msg: 'Developer velocity slowed in Sprint 5 due to API delays.', type: 'alert' },
    { title: 'Risk Predicted', msg: 'Deployment risk is 30% higher for the weekend release.', type: 'warning' },
    { title: 'Optimization', msg: 'Reallocating QA to Sprint 6 will increase delivery confidence by 12%.', type: 'info' },
  ])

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
      
      {/* ══ EXECUTIVE OVERVIEW ══════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {STATS.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 rounded-[32px] enterprise-glass border border-white/5 relative group cursor-default"
          >
            <div className={cn("mb-4 h-12 w-12 rounded-2xl flex items-center justify-center bg-white/5 shadow-inner transition-transform group-hover:scale-110", stat.color)}>
              {stat.icon}
            </div>
            <p className="text-[12px] font-bold text-slate-500 uppercase tracking-widest mb-1">{stat.label}</p>
            <div className="flex items-end gap-3">
              <h3 className="text-3xl font-black text-white">{stat.value}</h3>
              <span className={cn("text-[11px] font-bold mb-1", stat.trend.includes('+') ? 'text-emerald-400' : 'text-rose-400')}>
                {stat.trend}
              </span>
            </div>
            <div className={cn("absolute -bottom-2 -right-2 h-16 w-16 opacity-[0.03] blur-2xl rounded-full", stat.color.replace('text-', 'bg-'))} />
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
                <p className="text-sm text-slate-500 font-medium">System Intelligence Forecast: <span className="text-indigo-400">High Confidence</span></p>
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
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ dy: 10, fill: '#64748b', fontSize: 10 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(3, 4, 11, 0.9)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff' }}
                      itemStyle={{ color: '#818cf8' }}
                    />
                    <Area type="monotone" name="Velocity" dataKey="velocity" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorVelocity)" />
                    <Area type="monotone" name="Confidence %" dataKey="confidence" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" fill="transparent" />
                  </AreaChart>
                ) : activeTab === 'velocity' ? (
                  <BarChart data={VELOCITY_DATA}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ dy: 10, fill: '#64748b', fontSize: 10 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(3, 4, 11, 0.9)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff' }}
                    />
                    <Bar name="Planned" dataKey="planned" fill="rgba(255,255,255,0.08)" radius={[4, 4, 0, 0]} />
                    <Bar name="Delivered" dataKey="delivered" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : activeTab === 'risks' ? (
                  <LineChart data={RISK_DATA}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ dy: 10, fill: '#64748b', fontSize: 10 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(3, 4, 11, 0.9)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff' }}
                    />
                    <Line type="monotone" name="Risk Score" dataKey="score" stroke="#f43f5e" strokeWidth={4} activeDot={{ r: 8 }} />
                  </LineChart>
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
                      contentStyle={{ backgroundColor: 'rgba(3, 4, 11, 0.9)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff' }}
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

             <div className="space-y-6">
                {insights.map((insight, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-white/[0.03] border border-white/5 relative overflow-hidden group hover:bg-white/[0.05] transition-all">
                    <div className={cn(
                      "absolute left-0 top-0 bottom-0 w-1",
                      insight.type === 'alert' ? 'bg-rose-500' : insight.type === 'warning' ? 'bg-amber-500' : 'bg-indigo-500'
                    )} />
                    <h4 className="text-[14px] font-bold text-white mb-1">{insight.title}</h4>
                    <p className="text-[12px] text-slate-500 leading-relaxed font-medium">{insight.msg}</p>
                  </div>
                ))}
             </div>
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

      {/* ══ TEAM ACTIVITY & CONTRIBUTORS ════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <div className="p-8 rounded-[40px] enterprise-glass border border-white/5">
            <h3 className="text-xl font-black text-white tracking-tight mb-8 flex items-center gap-3">
              <Clock size={20} className="text-slate-500" /> Activity Feed
            </h3>
            <div className="space-y-6">
               {[
                 { user: 'Siddharth V.', action: 'merged PR #243 into', target: 'staging', time: '2 hours ago' },
                 { user: 'Arjun Sharma', action: 'approved architectural schema for', target: 'API Gateway', time: '5 hours ago' },
                 { user: 'Nisha K.', action: 'published wireframes design asset for', target: 'Dashboard UI', time: '1 day ago' },
               ].map((feed, i) => (
                 <div key={i} className="flex gap-4">
                    <div className="h-10 w-10 rounded-full bg-slate-800 border-2 border-indigo-500/20 shadow-xl flex-shrink-0 flex items-center justify-center font-bold text-xs text-white">
                      {feed.user.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-white font-medium">
                        <span className="font-bold">{feed.user}</span> {feed.action} <span className="text-indigo-400">{feed.target}</span>
                      </p>
                      <p className="text-[11px] text-slate-600 font-bold uppercase mt-1">{feed.time}</p>
                    </div>
                 </div>
               ))}
            </div>
         </div>

         <div className="p-8 rounded-[40px] enterprise-glass border border-white/5">
            <h3 className="text-xl font-black text-white tracking-tight mb-8 flex items-center gap-3">
              <Users size={20} className="text-slate-500" /> Key Contributors
            </h3>
            <div className="flex flex-wrap gap-4 items-center">
               {contributors.map((c, i) => (
                 <div key={i} className="group relative" title={`${c.name} - ${c.role}`}>
                    <div className="h-14 w-14 rounded-2xl bg-slate-800 border border-white/10 flex items-center justify-center text-lg font-bold text-slate-300 transition-transform hover:scale-110 cursor-pointer">
                      {c.initials}
                    </div>
                    <div className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emerald-500 ring-4 ring-[#0a0b1e]" />
                 </div>
               ))}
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
