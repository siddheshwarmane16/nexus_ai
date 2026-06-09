import { useState, useEffect } from "react"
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
    { id: 't1', title: 'Implement Auth0 Authentication', priority: 'High', tags: ['Security', 'Auth'], comments: 5, files: 2, assignee: 'SV', due: 'Jun 12', subtasks: { done: 1, total: 3 } },
    { id: 't2', title: 'Redesign UI Design System', priority: 'Medium', tags: ['UI/UX'], comments: 12, files: 8, assignee: 'NK', due: 'Jun 18', subtasks: { done: 4, total: 10 } },
  ],
  todo: [
    { id: 't3', title: 'API Integration with Stripe', priority: 'High', tags: ['Backend', 'Payment'], comments: 3, files: 1, assignee: 'SV', due: 'Jun 14', subtasks: { done: 0, total: 2 } },
    { id: 't4', title: 'Optimize Database Queries', priority: 'Low', tags: ['DB', 'Performance'], comments: 0, files: 0, assignee: 'SM', due: 'Jun 20', subtasks: { done: 1, total: 4 } },
  ],
  progress: [
    { id: 't5', title: 'Real-time WebSocket implementation', priority: 'High', tags: ['Networking'], comments: 8, files: 4, assignee: 'SV', due: 'Jun 11', subtasks: { done: 2, total: 3 } },
  ],
  done: [
    { id: 't6', title: 'Setup CI/CD Pipeline', priority: 'High', tags: ['DevOps'], comments: 2, files: 1, assignee: 'SM', due: 'Completed', subtasks: { done: 5, total: 5 } },
  ]
}

const COLUMNS = [
  { id: 'backlog', label: 'Backlog', border: 'border-t-slate-600', text: 'text-slate-400' },
  { id: 'todo', label: 'To Do', border: 'border-t-amber-500', text: 'text-amber-400' },
  { id: 'progress', label: 'In Progress', border: 'border-t-indigo-500', text: 'text-indigo-400' },
  { id: 'done', label: 'Completed', border: 'border-t-emerald-500', text: 'text-emerald-400' },
]

export default function BoardView({ activeProject }) {
  const [board, setBoard] = useState(() => {
    try {
      const stored = localStorage.getItem(`board_tasks_${activeProject?.id || 'default'}`)
      if (stored) return JSON.parse(stored)
    } catch {}
    return INITIAL_BOARD
  })

  useEffect(() => {
    localStorage.setItem(`board_tasks_${activeProject?.id || 'default'}`, JSON.stringify(board))
  }, [board, activeProject?.id])
  const [editingTask, setEditingTask] = useState(null)
  const [aiGoal, setAiGoal] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState("")
  const [activeColumnForNewTask, setActiveColumnForNewTask] = useState(null)

  // ─── Filter States ────────────────────────────────────────────────────
  const [selectedPriority, setSelectedPriority] = useState("All")
  const [selectedTag, setSelectedTag] = useState("All")

  const allTags = ["All", ...new Set(Object.values(board).flat().flatMap(t => t.tags || []))]

  const filteredTasks = (colId) => {
    return (board[colId] || []).filter(t => {
      const priorityMatch = selectedPriority === "All" || t.priority === selectedPriority
      const tagMatch = selectedTag === "All" || (t.tags && t.tags.includes(selectedTag))
      return priorityMatch && tagMatch
    })
  }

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
      files: 0,
      assignee: 'SM',
      due: 'Jun 22',
      subtasks: { done: 0, total: 1 }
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
          files: 0,
          assignee: 'AI',
          due: 'Sprint 14',
          subtasks: { done: 0, total: 2 }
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
    <div className="h-full flex flex-col p-8 overflow-y-auto bg-transparent custom-scroll">
      
      {/* Board Header & AI Tool */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-6">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight">Active Sprint</h2>
          <p className="text-slate-500 font-medium flex items-center gap-2 mt-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> 
            Agile Project Board
          </p>
        </div>

        {/* AI Task Generator Bar */}
        <div className="flex items-center gap-3 p-2 rounded-2xl bg-white/5 border border-white/5 min-w-[300px] max-w-lg flex-1 self-start xl:self-auto">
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

      {/* Sprint Progress Details */}
      <div className="mb-6 p-6 rounded-3xl enterprise-glass border border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
            <Target size={20} />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest leading-none">Active Scope</span>
            <h3 className="text-sm font-black text-white uppercase mt-1">Sprint 14: "Nexus Cloud Core"</h3>
          </div>
        </div>
        
        <div className="flex-1 max-w-md w-full">
          <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">
            <span>Sprint Completion (75%)</span>
            <span className="text-indigo-400">8 days remaining</span>
          </div>
          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 rounded-full" style={{ width: '75%' }} />
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-4 mb-8 bg-white/[0.01] p-3 rounded-2xl border border-white/5">
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Filters:</span>
        
        {/* Priority Filter */}
        <div className="flex items-center gap-1.5 border-r border-white/10 pr-4">
          {["All", "High", "Medium", "Low"].map(p => (
            <button
              key={p}
              onClick={() => setSelectedPriority(p)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all",
                selectedPriority === p ? "bg-indigo-500 text-white shadow-glow-indigo" : "bg-white/5 text-slate-500 hover:text-slate-300"
              )}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Tag Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-[500px] custom-scroll py-0.5">
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all whitespace-nowrap",
                selectedTag === tag ? "bg-emerald-500 text-white shadow-glow-emerald" : "bg-white/5 text-slate-500 hover:text-slate-300"
              )}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban Scrollable Area */}
      <div className="flex-1 overflow-x-auto pb-6 flex gap-6 custom-scroll">
         {COLUMNS.map((col, colIdx) => {
           const tasks = filteredTasks(col.id)
           return (
             <div 
               key={col.id} 
               className={cn(
                 "kanban-column flex flex-col p-4 rounded-[28px] enterprise-glass border border-white/5 w-[300px] flex-shrink-0 transition-all duration-300 hover:border-white/10 border-t-4",
                 col.border
               )}
             >
               
               {/* Column Header */}
               <div className="flex items-center justify-between px-2 mb-4">
                  <div className="flex items-center gap-3">
                     <h3 className={cn("text-[12px] font-black uppercase tracking-widest", col.text)}>{col.label}</h3>
                     <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/5 text-[9px] font-black text-slate-400">{tasks.length}</span>
                  </div>
               </div>

               {/* Task List */}
               <div className="flex-1 space-y-4 overflow-y-auto pr-1 custom-scroll flex flex-col">
                  {tasks.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
                       <Target size={22} className="text-slate-700 mb-2" />
                       <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">No Tasks</p>
                       <p className="text-[9px] text-slate-600 mt-0.5">Clear filters or add a sprint task.</p>
                    </div>
                  ) : (
                    <AnimatePresence>
                      {tasks.map((task, i) => (
                        <motion.div
                          key={task.id}
                          initial={{ opacity: 0, scale: 0.95, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="kanban-card group/card relative border border-white/5 hover:border-indigo-500/20 transition-all duration-300"
                        >
                          <div className="flex justify-between items-start mb-4">
                             <div className={cn(
                               "px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border shadow-sm scale-90 -ml-1",
                               task.priority === 'High' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' :
                               task.priority === 'Medium' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                               'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                             )}>
                               {task.priority}
                             </div>
                             <div className="flex items-center gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                               {colIdx > 0 && (
                                 <button 
                                   title="Move Left"
                                   onClick={() => moveTask(task.id, col.id, COLUMNS[colIdx - 1].id)}
                                   className="h-6 w-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                                 >
                                   <ArrowLeft size={11} />
                                 </button>
                               )}
                               {colIdx < COLUMNS.length - 1 && (
                                 <button 
                                   title="Move Right"
                                   onClick={() => moveTask(task.id, col.id, COLUMNS[colIdx + 1].id)}
                                   className="h-6 w-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                                 >
                                   <ArrowRight size={11} />
                                 </button>
                               )}
                               <button 
                                 onClick={() => deleteTask(task.id, col.id)}
                                 className="h-6 w-6 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white flex items-center justify-center transition-all"
                               >
                                 <Trash2 size={11} />
                               </button>
                             </div>
                          </div>

                          <h4 className="text-[14px] font-bold text-slate-200 group-hover/card:text-white transition-colors mb-4 leading-tight">{task.title}</h4>

                          <div className="flex flex-wrap gap-1.5 mb-4">
                             {task.tags.map(tag => (
                               <span key={tag} className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/5 text-[9px] font-bold text-slate-500 uppercase">{tag}</span>
                             ))}
                          </div>

                          {/* Subtasks progress indicator */}
                          {task.subtasks && (
                             <div className="mb-4">
                               <div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-500 mb-1 leading-none">
                                 <span>Subtasks</span>
                                 <span>{task.subtasks.done}/{task.subtasks.total}</span>
                               </div>
                               <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                 <div className="h-full bg-indigo-500 rounded-full transition-all duration-300" style={{ width: `${(task.subtasks.done / task.subtasks.total) * 100}%` }} />
                               </div>
                             </div>
                          )}

                          <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                             <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
                                   <MessageSquare size={11} /> {task.comments}
                                </div>
                                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
                                   <Paperclip size={11} /> {task.files}
                                </div>
                                {task.due && (
                                  <div className="flex items-center gap-1 text-[9px] font-black text-slate-500 uppercase">
                                     <Clock size={10} /> <span>{task.due}</span>
                                  </div>
                                )}
                             </div>
                             
                             <div className="h-7 w-7 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 flex items-center justify-center text-[9px] font-black text-indigo-400 uppercase shadow-inner">
                                {task.assignee || 'AI'}
                             </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  )}

                  {/* Add Inline */}
                  {activeColumnForNewTask === col.id ? (
                    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3 mt-auto flex-shrink-0">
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
                      className="w-full py-4 rounded-2xl border border-dashed border-white/5 text-slate-600 hover:text-white hover:border-indigo-500/20 transition-all flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wider mt-auto flex-shrink-0"
                    >
                       <Plus size={16} /> Add Task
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
