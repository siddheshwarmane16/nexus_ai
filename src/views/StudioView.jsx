import { useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import ReactMarkdown from "react-markdown"
import { 
  FileUp, 
  FileText, 
  Image as ImageIcon, 
  Sparkles, 
  Zap, 
  CheckCircle2, 
  Download,
  FileCode,
  FileSpreadsheet,
  Layers,
  Bot,
  BrainCircuit,
  Cpu,
  ArrowRight,
  Clipboard,
  Edit2,
  Check,
  ShieldAlert,
  AlertCircle,
  Calendar,
  Users
} from "lucide-react"
import { cn } from "../lib/utils"
import { callGeminiAPI } from "../api/gemini"
import mammoth from "mammoth"
import * as XLSX from "xlsx"
import * as pdfjsLib from "pdfjs-dist"

// Configure pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || '4.0.370'}/build/pdf.worker.min.js`

export default function StudioView() {
  const [files, setFiles] = useState([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [activeFile, setActiveFile] = useState(null)
  const [extractedText, setExtractedText] = useState("")
  const [visualAnalysis, setVisualAnalysis] = useState("")
  const [projectKit, setProjectKit] = useState(null)
  const [activeKitTab, setActiveKitTab] = useState("prd")
  const [copiedTab, setCopiedTab] = useState(null)
  const [isEditingKit, setIsEditingKit] = useState(false)
  const fileInputRef = useRef(null)

  // ─── Drag and Drop States & Helper ────────────────────────────────────
  const [isDragging, setIsDragging] = useState(false)
  
  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }
  
  const handleDragLeave = () => {
    setIsDragging(false)
  }
  
  const handleDrop = async (e) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const fakeEvent = { target: { files: e.dataTransfer.files } }
      await handleFileUpload(fakeEvent)
    }
  }

  const downloadMarkdown = (sectionKey, content) => {
    if (!content) return
    const element = document.createElement("a")
    const file = new Blob([content], {type: 'text/markdown'})
    element.href = URL.createObjectURL(file)
    element.download = `${activeFile?.name.split('.')[0] || 'nexus'}_${sectionKey}.md`
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const tabIcons = {
    prd: <FileText size={12} className="text-indigo-400" />,
    brd: <Layers size={12} className="text-sky-400" />,
    srs: <FileCode size={12} className="text-purple-400" />,
    wbs: <CheckCircle2 size={12} className="text-emerald-400" />,
    user_stories: <Users size={12} className="text-amber-400" />,
    sprint_plan: <Calendar size={12} className="text-rose-400" />,
    risk_register: <ShieldAlert size={12} className="text-orange-400" />,
    release_plan: <Zap size={12} className="text-pink-400" />,
    testing_strategy: <AlertCircle size={12} className="text-teal-400" />,
    deployment_plan: <Cpu size={12} className="text-blue-400" />
  }

  const handleFileUpload = async (e) => {
    const rawFiles = Array.from(e.target.files)
    const newFiles = []

    for (const f of rawFiles) {
      const fileId = Math.random().toString(36).substring(2, 9)
      let base64Image = null
      
      if (f.type.includes("image")) {
        base64Image = await new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = (e) => resolve(e.target.result)
          reader.readAsDataURL(f)
        })
      }

      newFiles.push({
        id: fileId,
        name: f.name,
        size: (f.size / (1024 * 1024)).toFixed(2) + ' MB',
        type: f.type,
        status: 'Ready',
        rawFile: f,
        base64: base64Image,
        ts: Date.now()
      })
    }

    setFiles(prev => [...newFiles, ...prev])
    if (newFiles.length > 0) {
      setActiveFile(newFiles[0])
      setExtractedText("")
      setVisualAnalysis("")
      setProjectKit(null)
    }
  }

  const runAnalysis = async (file) => {
    setIsAnalyzing(true)
    setActiveFile(file)
    setProjectKit(null)

    try {
      let text = ""
      
      // Parse file client-side
      if (file.type.includes("text/plain")) {
        text = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = (e) => resolve(e.target.result)
          reader.onerror = reject
          reader.readAsText(file.rawFile)
        })
      } else if (file.type.includes("sheet") || file.name.endsWith(".xlsx") || file.name.endsWith(".csv")) {
        const buffer = await file.rawFile.arrayBuffer()
        const workbook = XLSX.read(buffer, { type: "array" })
        workbook.SheetNames.forEach(sheetName => {
          const sheet = workbook.Sheets[sheetName]
          text += `Sheet: ${sheetName}\n` + XLSX.utils.sheet_to_csv(sheet) + "\n\n"
        })
      } else if (file.type.includes("word") || file.name.endsWith(".docx")) {
        const buffer = await file.rawFile.arrayBuffer()
        const result = await mammoth.extractRawText({ arrayBuffer: buffer })
        text = result.value
      } else if (file.type.includes("pdf")) {
        const buffer = await file.rawFile.arrayBuffer()
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i)
          const content = await page.getTextContent()
          text += content.items.map(item => item.str).join(" ") + "\n"
        }
      }

      setExtractedText(text)

      // AI Analysis Call
      if (file.base64) {
        // Image Visual Analysis (multimodal payload)
        const messages = [
          { role: 'user', content: 'Analyze this UI/Wireframe screenshot. Extract all visible features, design sections, flows, and describe the functional specifications.' }
        ]
        // Since callGeminiAPI doesn't support streaming, we use a single call
        // Note: we inject base64 image data inside buildPayload logic by attaching .image parameter to a message
        const imageMsg = { role: 'user', text: 'Analyze this UI/Wireframe screenshot.', image: file.base64 }
        const analysis = await callGeminiAPI([imageMsg], "You are a Principal UI/UX designer and software architect.")
        setVisualAnalysis(analysis)
        setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'Analyzed' } : f))
      } else if (text) {
        // Text Document Analysis
        const prompt = `Analyze this extracted document text:
"${text.substring(0, 4000)}"
Provide:
1. Executive Summary
2. Key functional requirements
3. Structural entities/tables or critical variables
4. Initial system roadmap.`
        const analysis = await callGeminiAPI(prompt, "You are a Principal Business Analyst and Architect.")
        setVisualAnalysis(analysis)
        setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'Analyzed' } : f))
      } else {
        setVisualAnalysis("No readable text content extracted. Please confirm the file type.")
      }

    } catch (err) {
      console.error(err)
      setVisualAnalysis(`Error analyzing asset: ${err.message}`)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const generateFullProjectKit = async () => {
    if (!activeFile) return
    setIsAnalyzing(true)
    
    try {
      const source = extractedText || visualAnalysis || "Generic software requirement specification"
      const prompt = `Based on this document source context:
"${source.substring(0, 3000)}"

Generate a comprehensive Product Delivery Kit. Return ONLY the 10 sections requested below, divided by a line consisting EXACTLY of "=== [SECTION_ID] ===" where SECTION_ID is the lowercase name of the section. Keep formatting as clean Markdown.

=== prd ===
# Product Requirement Document (PRD)
Specify product overview, requirements, UX flow.

=== brd ===
# Business Requirement Document (BRD)
Specify business goals, ROI analysis, stakeholders.

=== srs ===
# Software Requirement Specification (SRS)
Technical dependencies, performance constraints.

=== wbs ===
# Work Breakdown Structure (WBS)
List milestones and sprint breakdowns.

=== user_stories ===
# User Stories & Acceptance Criteria
List 3 key user stories with Gherkin Given-When-Then.

=== sprint_plan ===
# Sprint Roadmap
6-sprint velocity forecast and sprint goals.

=== risk_register ===
# Risk Register
List 3 risks with mitigation strategies.

=== release_plan ===
# Release & Deployment Plan
CI/CD deployment roadmap and rollback strategy.

=== testing_strategy ===
# Testing Strategy
Automation framework and manual test case scenarios.

=== deployment_plan ===
# Infrastructure Plan
Cloud architectures, hosting parameters.`

      const response = await callGeminiAPI(prompt, "You are a Senior Project Manager and Technical Architect.")
      
      // Parse the response into tabs
      const sections = {}
      const parts = response.split("===")
      
      parts.forEach(part => {
        const trimmed = part.trim()
        if (!trimmed) return
        
        const lines = trimmed.split("\n")
        const header = lines[0].replace(/\[|\]/g, "").trim().toLowerCase()
        const content = lines.slice(1).join("\n").trim()
        
        if (header) {
          sections[header] = content
        }
      })

      // Fallback fallback if parsing is weird
      if (Object.keys(sections).length < 3) {
        sections.prd = response
        sections.brd = "Business objectives and stakeholder matrix."
        sections.srs = "Technical specifications and dependencies."
        sections.wbs = "Milestones and task list."
        sections.user_stories = "User stories & acceptance criteria."
        sections.sprint_plan = "Sprint velocity and delivery schedule."
        sections.risk_register = "Risk identification and response."
        sections.release_plan = "Release criteria and rollback strategies."
        sections.testing_strategy = "Test cases and framework selection."
        sections.deployment_plan = "Infrastructure staging and production config."
      }

      setProjectKit(sections)
    } catch (err) {
      console.error(err)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text)
    setCopiedTab(key)
    setTimeout(() => setCopiedTab(null), 2000)
  }

  const handleTextEdit = (newText) => {
    setProjectKit(prev => ({
      ...prev,
      [activeKitTab]: newText
    }))
  }

  return (
    <div className="h-full flex overflow-hidden bg-transparent">
      
      {/* ══ LEFT: ASSET LIBRARY & UPLOAD ═══════════════════════════════════ */}
      <div className="w-[380px] flex flex-col border-r border-white/5 p-6 flex-shrink-0">
         <div className="mb-8">
            <h2 className="text-2xl font-black text-white tracking-tight mb-2">Doc Studio</h2>
            <p className="text-slate-500 font-medium text-xs uppercase tracking-wider">Multimodal Document Intelligence</p>
         </div>

         {/* Upload Zone */}
         <div 
           onClick={() => fileInputRef.current?.click()}
           onDragOver={handleDragOver}
           onDragLeave={handleDragLeave}
           onDrop={handleDrop}
           className={cn(
             "w-full h-36 rounded-[28px] border-2 border-dashed transition-all flex flex-col items-center justify-center gap-3 group cursor-pointer mb-8 relative overflow-hidden",
             isDragging 
               ? "border-indigo-500 bg-indigo-500/10 shadow-glow-indigo animate-pulse" 
               : "border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-indigo-500/20"
           )}
         >
            <input type="file" hidden ref={fileInputRef} multiple onChange={handleFileUpload} accept=".pdf,.docx,.xlsx,.csv,.txt,image/*" />
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
               <FileUp size={20} />
            </div>
            <div className="text-center px-4">
               <p className="text-[12px] font-bold text-white mb-0.5">Upload Asset</p>
               <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest leading-none">PDF, DOCX, XLSX, TXT, IMG</p>
            </div>
         </div>

         {/* File List */}
         <div className="flex-1 overflow-y-auto pr-2 custom-scroll space-y-3">
            <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-2">Asset Inventory</h3>
            <AnimatePresence>
               {files.map(file => (
                 <motion.div
                   key={file.id}
                   initial={{ opacity: 0, x: -10 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, scale: 0.95 }}
                   className={cn(
                     "p-3 rounded-xl border border-white/5 transition-all group flex items-center justify-between cursor-pointer",
                     activeFile?.id === file.id ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-white/5 hover:bg-white/[0.08]'
                   )}
                   onClick={() => { setActiveFile(file); setProjectKit(null); }}
                 >
                   <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0">
                        {file.type.includes('pdf') ? <FileText size={14} className="text-rose-400" /> : 
                         file.type.includes('image') ? <ImageIcon size={14} className="text-emerald-400" /> :
                         file.type.includes('sheet') || file.name.endsWith('.xlsx') || file.name.endsWith('.csv') ? <FileSpreadsheet size={14} className="text-amber-400" /> :
                         <FileText size={14} className="text-indigo-400" />}
                      </div>
                      <div className="flex-1 min-w-0">
                         <p className="text-[12px] font-bold text-white truncate">{file.name}</p>
                         <p className="text-[9px] font-bold text-slate-500 mt-0.5 uppercase tracking-widest">{file.size} · {file.status}</p>
                      </div>
                   </div>
                   <button 
                     onClick={(e) => { e.stopPropagation(); runAnalysis(file); }}
                     className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-indigo-500 text-white transition-all shadow-glow-indigo"
                   >
                      <Sparkles size={12} />
                   </button>
                 </motion.div>
               ))}
            </AnimatePresence>
         </div>
      </div>

      {/* ══ RIGHT: AI ANALYSIS & PROJECT KIT PANEL ═════════════════════════ */}
      <div className="flex-1 flex flex-col relative bg-black/10">
         {isAnalyzing ? (
            <div className="flex-1 flex flex-col items-center justify-center space-y-8 p-10">
               <div className="relative">
                  <div className="h-24 w-24 rounded-full border-4 border-indigo-500/10 border-t-indigo-500 animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center text-indigo-500">
                     <Cpu size={24} className="animate-pulse" />
                  </div>
               </div>
               
               <div className="text-center">
                  <h4 className="text-base font-black text-white mb-1">Nexus Intelligence pipeline...</h4>
                  <p className="text-xs text-slate-500 font-medium">Running parser, extracting text and executing analysis</p>
               </div>

               <div className="w-full max-w-xs space-y-3 pt-4 border-t border-white/5">
                 {[
                   { label: 'Parsing & Extracting Text', status: 'done' },
                   { label: 'Running Multi-Agent Models', status: 'active' },
                   { label: 'Synthesizing Project Kit Files', status: 'pending' }
                 ].map((step, idx) => (
                   <div key={idx} className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.01] border border-white/5">
                     <div className={cn(
                       "h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-black border",
                       step.status === 'done' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                       step.status === 'active' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 animate-pulse' :
                       'border-white/10 text-slate-600'
                     )}>
                       {step.status === 'done' ? '✓' : idx + 1}
                     </div>
                     <span className={cn(
                       "text-xs font-bold",
                       step.status === 'done' ? 'text-slate-400' :
                       step.status === 'active' ? 'text-white' :
                       'text-slate-600'
                     )}>
                       {step.label}
                     </span>
                   </div>
                 ))}
               </div>
            </div>
         ) : projectKit ? (
           // PROJECT KIT VIEW
           <div className="h-full flex flex-col p-6 overflow-hidden">
              <div className="flex items-center justify-between mb-6 flex-shrink-0">
                 <div>
                   <h3 className="text-xl font-black text-white">Project Case File</h3>
                   <p className="text-xs text-slate-500 font-medium mt-0.5">Complete 10-document Project Kit generated</p>
                 </div>
                 <div className="flex gap-2">
                    <button 
                      onClick={() => setIsEditingKit(!isEditingKit)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 font-bold text-xs hover:text-white hover:bg-white/10 transition-all"
                    >
                       <Edit2 size={14} /> {isEditingKit ? "Save Edit" : "Edit Document"}
                    </button>
                    <button 
                       onClick={() => downloadMarkdown(activeKitTab, projectKit[activeKitTab])}
                       className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs transition-all shadow-glow-indigo"
                     >
                        <Download size={14} /> Export MD
                     </button>
                 </div>
              </div>

              {/* Kit Tab Select */}
              <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white/5 border border-white/5 mb-6 flex-shrink-0">
                {Object.keys(projectKit).map(key => (
                  <button
                    key={key}
                    onClick={() => setActiveKitTab(key)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all",
                      activeKitTab === key ? "bg-indigo-500 text-white shadow-glow-indigo" : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                    )}
                  >
                    {tabIcons[key]}
                    <span>{key.replace('_', ' ')}</span>
                  </button>
                ))}
              </div>

              {/* Kit Content Workspace */}
              <div className="flex-1 rounded-[24px] bg-[#070814] border border-white/5 p-6 overflow-y-auto custom-scroll relative group">
                <button 
                  onClick={() => copyToClipboard(projectKit[activeKitTab], activeKitTab)}
                  className="absolute top-4 right-4 p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-all"
                >
                  {copiedTab === activeKitTab ? <Check size={16} className="text-emerald-400" /> : <Clipboard size={16} />}
                </button>
                
                {isEditingKit ? (
                  <textarea
                    value={projectKit[activeKitTab] || ""}
                    onChange={(e) => handleTextEdit(e.target.value)}
                    className="w-full h-full bg-transparent border-none outline-none text-slate-300 text-sm font-medium leading-relaxed font-mono resize-none"
                  />
                ) : (
                  <div className="prose prose-invert prose-sm max-w-none text-slate-300 leading-relaxed font-medium">
                     {projectKit[activeKitTab] ? (
                       <ReactMarkdown>{projectKit[activeKitTab]}</ReactMarkdown>
                     ) : (
                       <p className="italic text-slate-600">No content in this section.</p>
                     )}
                  </div>
                )}
              </div>
           </div>
         ) : activeFile ? (
           // INDIVIDUAL FILE SUMMARY VIEW
           <div className="h-full flex flex-col p-8 overflow-y-auto custom-scroll">
              <div className="flex items-center justify-between mb-8 flex-shrink-0">
                 <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-indigo-400">
                       <BrainCircuit size={20} />
                    </div>
                    <div>
                       <h3 className="text-xl font-black text-white">{activeFile.name}</h3>
                       <p className="text-xs font-bold text-indigo-400 uppercase tracking-[0.2em] mt-0.5">Asset Intelligence Pipeline Active</p>
                    </div>
                 </div>
              </div>

              {activeFile.status === 'Ready' ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-10">
                   <div className="h-16 w-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 text-indigo-400">
                      <Sparkles size={32} />
                   </div>
                   <h4 className="text-xl font-black text-white mb-2">Run Intelligence Pipeline</h4>
                   <p className="text-sm text-slate-500 max-w-sm mb-6">Process text, structures, or visual elements in the document before generating files.</p>
                   <button 
                     onClick={() => runAnalysis(activeFile)}
                     className="px-6 py-3 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm shadow-glow-indigo transition-all hover:scale-105 active:scale-95"
                   >
                     Process Asset
                   </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                   <div className="space-y-8">
                      <div className="p-6 rounded-2xl enterprise-glass border border-white/5">
                         <h4 className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-indigo-400" /> Pipeline Results
                         </h4>
                          <div className="prose prose-invert prose-sm text-slate-300 font-medium leading-relaxed max-w-none">
                             {visualAnalysis ? (
                               <ReactMarkdown>{visualAnalysis}</ReactMarkdown>
                             ) : (
                               <p className="text-slate-500 italic">No analysis results yet.</p>
                             )}
                          </div>
                      </div>
                   </div>

                   <div className="space-y-8">
                      <div className="p-6 rounded-2xl enterprise-glass border border-white/5">
                         <h4 className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Layers size={14} /> Extracted Metadata
                         </h4>
                         <div className="space-y-3">
                            <div className="flex justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                              <span className="text-xs text-slate-500 font-bold">Characters Parsed</span>
                              <span className="text-xs text-white font-black">{extractedText.length || 0}</span>
                            </div>
                            <div className="flex justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                              <span className="text-xs text-slate-500 font-bold">File Format</span>
                              <span className="text-xs text-white font-black uppercase">{activeFile.type.split('/')[1] || activeFile.name.split('.').pop()}</span>
                            </div>
                         </div>
                      </div>
                      
                      <button 
                        onClick={generateFullProjectKit}
                        className="w-full py-5 rounded-[24px] bg-gradient-to-br from-indigo-500 to-violet-700 text-white font-black text-sm shadow-glow-indigo transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
                      >
                         <Zap size={18} fill="white" /> Generate Complete Project Kit
                      </button>
                   </div>
                </div>
              )}
           </div>
         ) : (
           <div className="h-full flex flex-col items-center justify-center text-center p-20">
              <div className="h-24 w-24 rounded-[36px] bg-white/[0.01] border border-white/5 flex items-center justify-center mb-8 shadow-2xl">
                 <Bot size={40} className="text-slate-800" />
              </div>
              <h3 className="text-3xl font-black text-white mb-2 tracking-tighter italic">Select an asset</h3>
              <p className="text-slate-500 max-w-sm text-sm font-medium leading-relaxed italic">Upload or select a document to activate the Neural Analysis Pipeline.</p>
           </div>
         )}
      </div>

    </div>
  )
}
