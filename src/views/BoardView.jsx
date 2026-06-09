import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  Plus, 
  MoreHorizontal, 
  Clock, 
  AlertCircle,
  CheckCircle2,
  Users,
  MessageSquare,
  Paperclip,
  Sparkles,
  Zap,
  Target,
  Trash2,
  ArrowRight,
  ArrowLeft
} from "lucide-react"
import { cn } from "../lib/utils"
import { callGeminiAPI } from "../api/gemini"

const INITIAL_BOARD = {
  backlog: [
    { id: 't1', title: 'Implement Auth0 Authentication', priority: 'High', tags: ['Security', 'Auth'], comments: 5, files: 2 },
    { id: 't2', title: 'Redesign UI Design System', priority: 'Medium', tags: ['UI/UX'], comments: 12, files: 8 },
  ],
  todo: [
    { id: 't3', title: 'API Integration with Stripe', priority: 'High', tags: ['Backend', 'Payment'], comments: 3, files: 1 },
    { id: 't4', title: 'Optimize Database Queries', priority: 'Low', tags: ['DB', 'Performance'], comments: 0, files: 0 },
  ],
  progress: [
    { id: 't5', title: 'Real-time WebSocket implementation', priority: 'High', tags: ['Networking'], comments: 8, files: 4 },
  ],
  done: [
    { id: 't6', title: 'Setup CI/CD Pipeline', priority: 'High', tags: ['DevOps'], comments: 2, files: 1 },
  ]
}

const COLUMNS = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'todo', label: 'To Do' },
  { id: 'progress', label: 'In Progress' },
  { id: 'done', label: 'Completed' },
]

export default function BoardView() {
  const [board, setBoard] = useState(INITIAL_BOARD)
  const [editingTask, setEditingTask] = useState(null)
  const [aiGoal, setAiGoal] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState("")
  const [activeColumnForNewTask, setActiveColumnForNewTask] = useState(null)

  const moveTask = (taskId, fromCol, toCol) => {
    const task = board[fromCol].find(t => t.id === taskId)
    if (!task) return
    setBoard(prev => ({
      ...prev,
      [fromCol]: prev[fromCol].filter(t => t.id !== taskId),
      [toCol]: [...prev[toCol], task]
    }))
  }

  const deleteTask = (taskId, colId) => {
    setBoard(prev => ({
      ...prev,
      [colId]: prev[colId].filter(t => t.id !== taskId)
    }))
  }

  const handleAddTask = (colId) => {
    if (!newTaskTitle.trim()) return
    const newTask = {
      id: 't_' + Math.random().toString(36).substring(2, 9),
      title: newTaskTitle,
      priority: 'Medium',
      tags: ['General'],
      comments: 0,
      files: 0
    }
    setBoard(prev => ({
      ...prev,
      [colId]: [...prev[colId], newTask]
    }))
    setNewTaskTitle("")
    setActiveColumnForNewTask(null)
  }

  const generateTasksWithAI = async () => {
    if (!aiGoal.trim()) return
    setIsGenerating(true)
    try {
      const prompt = `The user wants to generate software engineering tasks for this goal: "${aiGoal}".
Generate 3 realistic sprint tasks. Return ONLY a valid JSON array of task objects, with no extra text or markdown wrappers. Example structure:
[
  { "title": "Implement JWT authorization flows", "priority": "High", "tags": ["Security", "Auth"] },
  { "title": "Setup PostgreSQL migrations", "priority": "Medium", "tags": ["DB"] }
]`
      const response = await callGeminiAPI(prompt, "You are a Scrum Master and Product Manager.")
      
      // Clean potential markdown wrappers
      const cleaned = response.replace(/```json/g, "").replace(/```/g, "").trim()
      const parsed = JSON.parse(cleaned)
      
      if (Array.isArray(parsed)) {
        const mapped = parsed.map(t => ({
          id: 'ai_' + Math.random().toString(36).substring(2, 9),
          title: t.title,
          priority: t.priority || 'Medium',
          tags: t.tags || ['AI Generated'],
          comments: 0,
          files: 0
        }))
        
        setBoard(prev => ({
          ...prev,
          todo: [...prev.todo, ...mapped]
        }))
        setAiGoal("")
      }
    } catch (err) {
      console.error("Failed to generate AI tasks", err)
      // Fallback fallback
      const fallback = [
        { id: 'fb1', title: `Setup boilerplate for: ${aiGoal}`, priority: 'High', tags: ['Scaffold'], comments: 0, files: 0 },
        { id: 'fb2', title: `Conduct requirements analysis: ${aiGoal}`, priority: 'Medium', tags: ['BA'], comments: 0, files: 0 }
      ]
      setBoard(prev => ({
        ...prev,
        todo: [...prev.todo, ...fallback]
      }))
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="h-full flex flex-col p-8 overflow-hidden bg-transparent">
      
      {/* Board Header & AI Tool */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight">Active Sprint</h2>
          <p className="text-slate-500 font-medium flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 pulse-dot" /> 
            Sprint 14: "Nexus Cloud" · <span className="text-indigo-400">8 days remaining</span>
          </p>
        </div>

        {/* AI Task Generator Bar */}
        <div className="flex items-center gap-3 p-2 rounded-2xl bg-white/5 border border-white/5 min-w-[320px] max-w-lg flex-1">
           <Sparkles size={16} className="text-indigo-400 ml-2" />
           <input 
             type="text" 
             value={aiGoal}
             onChange={(e) => setAiGoal(e.target.value)}
             placeholder="AI Task Generator: e.g. User Profile System..." 
             className="bg-transparent text-[13px] border-none outline-none text-white w-full placeholder:text-slate-600"
             onKeyDown={(e) => { if (e.key === 'Enter') generateTasksWithAI(); }}
           />
           <button 
             onClick={generateTasksWithAI}
             disabled={isGenerating}
             className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs shadow-glow-indigo transition-all disabled:opacity-50 flex-shrink-0"
           >
              {isGenerating ? "Planning..." : "Generate"}
           </button>
        </div>
      </div>

      {/* Kanban Scrollable Area */}
      <div className="flex-1 overflow-x-auto pb-6 flex gap-8 custom-scroll">
         {COLUMNS.map((col, colIdx) => {
           const tasks = board[col.id] || []
           return (
             <div key={col.id} className="kanban-column group">
               
               {/* Column Header */}
               <div className="flex items-center justify-between px-2 mb-4">
                  <div className="flex items-center gap-3">
                     <h3 className="text-[14px] font-black uppercase tracking-widest text-slate-400 group-hover:text-white transition-colors">{col.label}</h3>
                     <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/5 text-[10px] font-black text-slate-500">{tasks.length}</span>
                  </div>
               </div>

               {/* Task List */}
               <div className="flex-1 space-y-4 overflow-y-auto pr-1 custom-scroll">
                  <AnimatePresence>
                    {tasks.map((task, i) => (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="kanban-card group/card relative"
                      >
                        <div className="flex justify-between items-start mb-4">
                           <div className={cn(
                             "px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border shadow-sm",
                             task.priority === 'High' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' :
                             task.priority === 'Medium' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                             'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                           )}>
                             {task.priority}
                           </div>
                           <div className="flex items-center gap-1.5 opacity-0 group-hover/card:opacity-100 transition-opacity">
                             {colIdx > 0 && (
                               <button 
                                 title="Move Left"
                                 onClick={() => moveTask(task.id, col.id, COLUMNS[colIdx - 1].id)}
                                 className="h-6 w-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                               >
                                 <ArrowLeft size={12} />
                               </button>
                             )}
                             {colIdx < COLUMNS.length - 1 && (
                               <button 
                                 title="Move Right"
                                 onClick={() => moveTask(task.id, col.id, COLUMNS[colIdx + 1].id)}
                                 className="h-6 w-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                               >
                                 <ArrowRight size={12} />
                               </button>
                             )}
                             <button 
                               onClick={() => deleteTask(task.id, col.id)}
                               className="h-6 w-6 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white flex items-center justify-center transition-all"
                             >
                               <Trash2 size={12} />
                             </button>
                           </div>
                        </div>

                        <h4 className="text-[15px] font-bold text-slate-200 group-hover/card:text-white transition-colors mb-4 leading-tight">{task.title}</h4>

                        <div className="flex flex-wrap gap-2 mb-6">
                           {task.tags.map(tag => (
                             <span key={tag} className="px-2 py-1 rounded-lg bg-white/5 border border-white/5 text-[10px] font-bold text-slate-500 uppercase">{tag}</span>
                           ))}
                        </div>

                        <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                           <div className="flex items-center gap-4">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                                 <MessageSquare size={12} /> {task.comments}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                                 <Paperclip size={12} /> {task.files}
                              </div>
                           </div>
                           <div className="h-7 w-7 rounded-full bg-slate-800 border-2 border-white/5 flex items-center justify-center text-[10px] font-black text-slate-400">{task.id.startsWith('ai') ? 'AI' : 'U'}</div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Add Inline */}
                  {activeColumnForNewTask === col.id ? (
                    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                      <input 
                        type="text" 
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="Task name..."
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-indigo-500/50"
                        onKeyDown={(e) => { if (e.key === 'Enter') handleAddTask(col.id); }}
                      />
                      <div className="flex gap-2 justify-end">
                        <button onClick={() => setActiveColumnForNewTask(null)} className="px-3 py-1.5 rounded-lg hover:bg-white/5 text-xs text-slate-400 font-bold">Cancel</button>
                        <button onClick={() => handleAddTask(col.id)} className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold">Create</button>
                      </div>
                    </div>
                  ) : (
                    <button 
                      onClick={() => setActiveColumnForNewTask(col.id)}
                      className="w-full py-4 rounded-2xl border-2 border-dashed border-white/5 text-slate-600 hover:text-white hover:border-indigo-500/20 transition-all flex items-center justify-center gap-2 font-bold text-sm"
                    >
                       <Plus size={18} /> Add Task
                    </button>
                  )}
               </div>
             </div>
           )
         })}
      </div>

    </div>
  )
}
