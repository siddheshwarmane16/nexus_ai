import { useState, useRef, useEffect } from "react"
import { 
  Send, 
  Paperclip, 
  Sparkles, 
  Cpu, 
  Bot, 
  BrainCircuit, 
  Square, 
  Plus, 
  MessageSquare,
  Zap,
  RotateCcw,
  Copy,
  Check,
  MoreHorizontal,
  ChevronRight,
  Terminal,
  Code,
  Network,
  X,
  ImageIcon
} from "lucide-react"
import ReactMarkdown from "react-markdown"
import { motion, AnimatePresence } from "framer-motion"
import { callGeminiAPIStream, callGeminiAPI } from "../api/gemini"
import { cn } from "../lib/utils"
import mermaid from "mermaid"

// Initialize mermaid with error suppression
mermaid.initialize({
  startOnLoad: true,
  theme: "dark",
  securityLevel: "loose",
  fontFamily: "Outfit, sans-serif",
  suppressErrorRendering: true
})

// Heals incomplete or truncated Mermaid diagram syntax
function healMermaidChart(chart) {
  let text = chart.trim()
  if (!text) return ""

  // Standardize newlines
  const lines = text.split(/\r?\n/)
  const healedLines = []
  const bracketStack = []
  let inQuotes = false

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]

    // Skip empty line at the end
    if (i === lines.length - 1 && !line.trim()) {
      continue
    }

    let healedLine = ""
    for (let j = 0; j < line.length; j++) {
      const char = line[j]

      if (inQuotes) {
        if (char === '"') {
          inQuotes = false
        }
        healedLine += char
      } else {
        if (char === '"') {
          inQuotes = true
          healedLine += char
        } else if (char === '[') {
          bracketStack.push(']')
          healedLine += char
        } else if (char === '(') {
          bracketStack.push(')')
          healedLine += char
        } else if (char === '{') {
          bracketStack.push('}')
          healedLine += char
        } else if (char === ']') {
          const idx = bracketStack.lastIndexOf(']')
          if (idx !== -1) {
            bracketStack.splice(idx)
          }
          healedLine += char
        } else if (char === ')') {
          const idx = bracketStack.lastIndexOf(')')
          if (idx !== -1) {
            bracketStack.splice(idx)
          }
          healedLine += char
        } else if (char === '}') {
          const idx = bracketStack.lastIndexOf('}')
          if (idx !== -1) {
            bracketStack.splice(idx)
          }
          healedLine += char
        } else {
          healedLine += char
        }
      }
    }
    healedLines.push(healedLine)
  }

  // Heal the last line
  let lastLineIdx = healedLines.length - 1
  if (lastLineIdx >= 0) {
    let lastLine = healedLines[lastLineIdx]

    // Close open double quote
    if (inQuotes) {
      lastLine += '"'
      inQuotes = false
    }

    // Close remaining open brackets
    while (bracketStack.length > 0) {
      const closing = bracketStack.pop()
      lastLine += closing
    }

    // Clean up trailing links/arrows/connectors
    // 1. Clean up " -- text" where the arrow never finished
    if (lastLine.includes(" -- ") && !lastLine.includes("-->") && !lastLine.includes("->")) {
      lastLine = lastLine.split(" -- ")[0]
    }

    // 2. Remove trailing arrows, links, and label delimiters at the end of the line
    lastLine = lastLine.replace(/(?:-->|->|==>|-\.-\>|-\.-|--|&)\s*(?:\|[^|]*\|?)?\s*$/, '')

    // 3. If there is still an odd number of pipes (e.g. A --> |text), close the pipe
    const pipeCount = (lastLine.match(/\|/g) || []).length
    if (pipeCount % 2 !== 0) {
      lastLine += "|"
    }

    // 4. If the last line ends with a colon (common in sequence diagrams), append placeholder
    if (lastLine.trim().endsWith(':')) {
      lastLine = lastLine.trim() + " ..."
    }

    // 5. Clean up truncated ER relationships (e.g. CUSTOMER ||-- or ||--o{)
    lastLine = lastLine.replace(/[|o{}.-]{4,}\s*$/, '')

    healedLines[lastLineIdx] = lastLine
  }

  const cleanHealed = healedLines
    .map(line => line.trimEnd())
    .filter(line => line.trim().length > 0)

  return cleanHealed.join('\n')
}

// Custom Mermaid Diagram Renderer
function MermaidRenderer({ chart }) {
  const [svg, setSvg] = useState("")
  const [isValid, setIsValid] = useState(false)
  const containerId = useRef("mermaid-" + Math.random().toString(36).substring(2, 9))

  useEffect(() => {
    let active = true
    const parseAndRender = async () => {
      const cleanChart = chart.trim()
      if (!cleanChart) return

      const healed = healMermaidChart(cleanChart)
      if (!healed) return

      try {
        // Validate diagram syntax of healed chart
        await mermaid.parse(healed)
        
        // Generate unique render ID to prevent DOM collision
        const renderId = containerId.current + "-svg-" + Math.random().toString(36).substring(2, 7)
        const { svg: renderedSvg } = await mermaid.render(renderId, healed)
        if (active) {
          setSvg(renderedSvg)
          setIsValid(true)
        }
      } catch (err) {
        if (active) {
          setIsValid(false)
        }
      }
    }
    parseAndRender()
    return () => {
      active = false
    }
  }, [chart])

  // While invalid (e.g. streaming or syntax error), render as a clean code block
  if (!isValid || !svg) {
    return (
      <pre className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 text-slate-400 text-xs font-mono my-4 overflow-x-auto whitespace-pre-wrap max-w-full">
        {chart}
      </pre>
    )
  }

  return (
    <div 
      className="p-5 rounded-2xl bg-slate-950/40 border border-white/5 flex items-center justify-center my-4 overflow-x-auto select-none shadow-inner backdrop-blur-sm"
      dangerouslySetInnerHTML={{ __html: svg }} 
    />
  )
}

const AGENTS = [
  { 
    id: 'PM', 
    name: 'Project Manager', 
    color: 'bg-indigo-500', 
    text: 'text-indigo-400', 
    border: 'border-indigo-500/30', 
    prompt: `You are an elite Project Manager AI Agent with deep expertise in software delivery, Agile, and enterprise project management.

RESPONSE RULES (MANDATORY):
1. Give DETAILED, comprehensive answers — never short or vague. Aim for thorough, professional-grade responses.
2. Use **bold headings** (## and ###), bullet points, numbered lists, and tables to structure your answer.
3. When discussing workflows, timelines, dependencies, or processes — you MUST include a Mermaid diagram.
4. For Mermaid diagrams, use this EXACT format (triple backtick with "mermaid" language tag):

\`\`\`mermaid
graph TD
    A[Step 1] --> B[Step 2]
    B --> C[Step 3]
\`\`\`

5. Keep diagrams clean with 4-10 nodes max. Use simple labels (no special chars like parentheses in labels).
6. Cover: milestones, WBS breakdown, resource allocation, sprint planning, Gantt-style roadmaps, risk flags.
7. Always end with **Next Steps** or **Recommendations**.` 
  },
  { 
    id: 'BA', 
    name: 'Business Analyst', 
    color: 'bg-sky-500', 
    text: 'text-sky-400', 
    border: 'border-sky-500/30', 
    prompt: `You are an elite Business Analyst AI Agent specializing in requirements engineering, user story mapping, and business process analysis.

RESPONSE RULES (MANDATORY):
1. Give DETAILED, comprehensive answers — never short or vague. Provide professional-grade analysis.
2. Structure responses with **bold headings** (## and ###), markdown tables, and numbered lists.
3. Include user stories in Gherkin format (Given-When-Then) with clear acceptance criteria.
4. When describing business flows or processes, you MUST include a Mermaid diagram using this EXACT format:

\`\`\`mermaid
graph TD
    A[Start] --> B[Process]
    B --> C[Decision]
    C --> D[End]
\`\`\`

5. Keep diagrams clean with 4-10 nodes. Use simple text labels only.
6. Use markdown tables for requirements matrices, feature comparisons, and priority rankings.
7. Cover: functional requirements, non-functional requirements, stakeholder analysis, use cases.
8. Always end with **Key Decisions Needed** or **Open Questions**.` 
  },
  { 
    id: 'SM', 
    name: 'Scrum Master', 
    color: 'bg-emerald-500', 
    text: 'text-emerald-400', 
    border: 'border-emerald-500/30', 
    prompt: `You are an elite Scrum Master AI Agent with deep expertise in Agile ceremonies, sprint management, and team velocity optimization.

RESPONSE RULES (MANDATORY):
1. Give DETAILED, comprehensive answers — never short or vague. Be thorough and actionable.
2. Structure with **bold headings** (## and ###), bullet points, and markdown tables.
3. When showing sprint flows, ceremonies, or processes — you MUST include a Mermaid diagram:

\`\`\`mermaid
graph TD
    A[Sprint Planning] --> B[Daily Standup]
    B --> C[Sprint Review]
    C --> D[Retrospective]
\`\`\`

4. Keep diagrams clean with 4-10 nodes. Use simple labels.
5. Use tables for velocity tracking, sprint backlogs, and capacity planning.
6. Cover: sprint goals, DoD, burndown analysis, impediment tracking, retrospective insights.
7. Always end with **Action Items** or **Improvement Areas**.` 
  },
  { 
    id: 'SA', 
    name: 'Architect', 
    color: 'bg-purple-500', 
    text: 'text-purple-400', 
    border: 'border-purple-500/30', 
    prompt: `You are an elite Software Architect AI Agent specializing in system design, microservices, database modeling, and API architecture.

RESPONSE RULES (MANDATORY):
1. Give DETAILED, comprehensive answers — never short or vague. Provide production-grade architecture guidance.
2. Structure with **bold headings** (## and ###), code blocks, and markdown tables.
3. You MUST ALWAYS include at least one Mermaid diagram in EVERY response. Use this EXACT format:

For system architecture:
\`\`\`mermaid
graph TD
    A[Client App] --> B[API Gateway]
    B --> C[Auth Service]
    B --> D[Core Service]
    D --> E[Database]
\`\`\`

For database schemas:
\`\`\`mermaid
erDiagram
    USER ||--o{ ORDER : places
    ORDER ||--|{ ITEM : contains
\`\`\`

For API flows:
\`\`\`mermaid
sequenceDiagram
    Client->>API: Request
    API->>DB: Query
    DB-->>API: Result
    API-->>Client: Response
\`\`\`

4. Keep diagrams clean with 4-10 nodes. Use simple labels without special characters.
5. Use tables for tech stack comparisons, API endpoint definitions, and schema field descriptions.
6. Cover: architecture patterns, scalability, security, data models, API contracts.
7. Always end with **Architecture Decision Records** or **Trade-offs**.` 
  },
  { 
    id: 'DO', 
    name: 'DevOps', 
    color: 'bg-amber-500', 
    text: 'text-amber-400', 
    border: 'border-amber-500/30', 
    prompt: `You are an elite DevOps AI Agent specializing in CI/CD pipelines, cloud infrastructure, containerization, and deployment automation.

RESPONSE RULES (MANDATORY):
1. Give DETAILED, comprehensive answers — never short or vague.
2. Structure with **bold headings** (## and ###), code blocks (yaml, dockerfile, bash), and tables.
3. When showing pipelines, deployment flows, or infrastructure — you MUST include a Mermaid diagram:

\`\`\`mermaid
graph LR
    A[Code Push] --> B[Build]
    B --> C[Test]
    C --> D[Deploy Staging]
    D --> E[Deploy Prod]
\`\`\`

4. Keep diagrams clean with 4-10 nodes. Use simple labels.
5. Include actual config snippets (Docker, K8s YAML, CI configs) in code blocks.
6. Cover: pipeline design, environment strategy, monitoring, security scanning, rollback plans.
7. Always end with **Deployment Checklist** or **Monitoring Setup**.` 
  },
  { 
    id: 'QA', 
    name: 'QA Engineer', 
    color: 'bg-rose-500', 
    text: 'text-rose-400', 
    border: 'border-rose-500/30', 
    prompt: `You are an elite QA Engineer AI Agent specializing in test strategy, automation frameworks, and quality assurance processes.

RESPONSE RULES (MANDATORY):
1. Give DETAILED, comprehensive answers — never short or vague.
2. Structure with **bold headings** (## and ###), markdown tables for test cases, and code blocks for test scripts.
3. When showing test flows or QA processes — you MUST include a Mermaid diagram:

\`\`\`mermaid
graph TD
    A[Requirements Review] --> B[Test Planning]
    B --> C[Test Design]
    C --> D[Execution]
    D --> E[Defect Tracking]
    E --> F[Sign-off]
\`\`\`

4. Keep diagrams clean with 4-10 nodes. Use simple labels.
5. Use tables with columns: Test ID, Description, Steps, Expected Result, Priority.
6. Cover: test strategy, test cases (positive + negative), automation approach, edge cases, performance criteria.
7. Always end with **Quality Gates** or **Test Coverage Summary**.` 
  },
  { 
    id: 'RM', 
    name: 'Risk Manager', 
    color: 'bg-orange-500', 
    text: 'text-orange-400', 
    border: 'border-orange-500/30', 
    prompt: `You are an elite Risk Management AI Agent specializing in technical risk assessment, mitigation planning, and compliance analysis.

RESPONSE RULES (MANDATORY):
1. Give DETAILED, comprehensive answers — never short or vague.
2. Structure with **bold headings** (## and ###), risk matrices as markdown tables, and severity flags.
3. When showing escalation flows or risk processes — you MUST include a Mermaid diagram:

\`\`\`mermaid
graph TD
    A[Risk Identified] --> B[Assessment]
    B --> C{Severity}
    C -->|High| D[Escalate]
    C -->|Low| E[Monitor]
    D --> F[Mitigation Plan]
\`\`\`

4. Keep diagrams clean with 4-10 nodes. Use simple labels.
5. Use tables with: Risk ID, Description, Probability, Impact, Severity, Mitigation, Owner.
6. Cover: technical risks, delivery risks, resource risks, dependency risks, compliance risks.
7. Always end with **Risk Mitigation Priorities** or **Contingency Plans**.` 
  },
  { 
    id: 'DA', 
    name: 'Documentation', 
    color: 'bg-teal-500', 
    text: 'text-teal-400', 
    border: 'border-teal-500/30', 
    prompt: `You are an elite Technical Documentation AI Agent specializing in PRDs, SRS documents, API documentation, and technical writing.

RESPONSE RULES (MANDATORY):
1. Give DETAILED, comprehensive answers — never short or vague. Write production-quality documentation.
2. Structure with **bold headings** (## and ###), numbered sections, tables, and clean formatting.
3. When showing document workflows or information architecture — you MUST include a Mermaid diagram:

\`\`\`mermaid
graph TD
    A[Requirements] --> B[PRD Draft]
    B --> C[Review]
    C --> D[Approval]
    D --> E[Published]
\`\`\`

4. Keep diagrams clean with 4-10 nodes. Use simple labels.
5. Include table of contents style structure, version history tables, and glossary sections.
6. Cover: document purpose, scope, audience, detailed sections with cross-references.
7. Always end with **Document Status** or **Review Checklist**.` 
  },
]

const DIAGRAM_INSTRUCTION = `
CRITICAL DIAGRAM RULES:
- You MUST include at least ONE Mermaid diagram in your response when the topic involves any process, flow, architecture, or relationship.
- Use triple backticks with "mermaid" language identifier.
- Keep diagrams between 4-10 nodes for clarity.
- Use ONLY simple alphanumeric labels inside brackets. NO parentheses, quotes, or special characters in node labels.
- Ensure all arrows are complete (use --> or --- or ==>).
- ALWAYS close all brackets and braces.
- Prefer "graph TD" for top-down flows, "graph LR" for left-right pipelines, "erDiagram" for databases, "sequenceDiagram" for API calls.
- NEVER truncate or abbreviate diagrams. Complete every diagram fully.`

export default function NexusView() {
  const [messages, setMessages] = useState([])
  const [copiedMsgId, setCopiedMsgId] = useState(null)
  
  const handleCopyMessage = (text, idx) => {
    navigator.clipboard.writeText(text)
    setCopiedMsgId(idx)
    setTimeout(() => setCopiedMsgId(null), 2000)
  }

  const [draft, setDraft] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingText, setStreamingText] = useState("")
  const [activeAgent, setActiveAgent] = useState('PM')
  const [isCascadeMode, setIsCascadeMode] = useState(false)
  const [cascadeStep, setCascadeStep] = useState(null)
  const [pendingImage, setPendingImage] = useState(null)
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  
  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  useEffect(() => { scrollToBottom() }, [messages, streamingText, cascadeStep])

  const currentAgentInfo = AGENTS.find(a => a.id === activeAgent) || AGENTS[0]

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    const reader = new FileReader()
    reader.onload = (event) => {
      setPendingImage(event.target.result)
    }
    reader.readAsDataURL(file)
  }

  const runCascadeCollaboration = async (userPrompt) => {
    setIsStreaming(true)
    
    // 1. Business Analyst analyzes requirements
    setCascadeStep('BA')
    const baPrompt = `Project Goal: "${userPrompt}"

As the Business Analyst, provide a comprehensive requirements analysis including:
1. At least 5 detailed functional requirements with priority levels
2. 3 non-functional requirements
3. 2 user stories in Gherkin format with acceptance criteria
4. A process flow diagram using Mermaid
5. A requirements priority matrix table`
    const baResponse = await callGeminiAPI(baPrompt, AGENTS.find(a => a.id === 'BA').prompt + DIAGRAM_INSTRUCTION)
    setMessages(prev => [...prev, { role: 'assistant', agent: 'BA', text: baResponse, ts: Date.now() }])

    // 2. Architect designs system
    setCascadeStep('SA')
    const saPrompt = `Based on these requirements:\n${baResponse}\n\nAs the Software Architect, provide a complete system design including:
1. High-level architecture diagram using Mermaid
2. Database schema with an ER diagram using Mermaid erDiagram
3. API endpoint table with methods, paths, and descriptions
4. Technology stack recommendations with justifications
5. Key architectural decisions and trade-offs`
    const saResponse = await callGeminiAPI(saPrompt, AGENTS.find(a => a.id === 'SA').prompt + DIAGRAM_INSTRUCTION)
    setMessages(prev => [...prev, { role: 'assistant', agent: 'SA', text: saResponse, ts: Date.now() }])

    // 3. QA generates test plan
    setCascadeStep('QA')
    const qaPrompt = `Based on the architecture:\n${saResponse}\n\nAs the QA Engineer, create a comprehensive test strategy including:
1. Test approach overview with a QA process flow Mermaid diagram
2. At least 5 test cases in a structured table with Test ID, Description, Steps, Expected Result, and Priority
3. Automation strategy and recommended tools
4. Performance testing criteria
5. Quality gates for release`
    const qaResponse = await callGeminiAPI(qaPrompt, AGENTS.find(a => a.id === 'QA').prompt + DIAGRAM_INSTRUCTION)
    setMessages(prev => [...prev, { role: 'assistant', agent: 'QA', text: qaResponse, ts: Date.now() }])

    // 4. Project Manager provides sprint timeline
    setCascadeStep('PM')
    const pmPrompt = `Project: "${userPrompt}"

As the Project Manager, synthesize a complete delivery plan including:
1. Sprint roadmap with a Mermaid flowchart showing the delivery timeline
2. WBS breakdown with tasks, owners, and estimates in a table
3. Resource allocation plan
4. Key milestones and deliverables
5. Risk flags and dependencies
6. Recommended team composition`
    const pmResponse = await callGeminiAPI(pmPrompt, AGENTS.find(a => a.id === 'PM').prompt + DIAGRAM_INSTRUCTION)
    setMessages(prev => [...prev, { role: 'assistant', agent: 'PM', text: pmResponse, ts: Date.now() }])

    setCascadeStep(null)
    setIsStreaming(false)
  }

  const sendMessage = async () => {
    if (!draft.trim() && !pendingImage) return
    
    const userMsg = { 
      role: 'user', 
      text: draft, 
      image: pendingImage, 
      ts: Date.now() 
    }
    
    setMessages(prev => [...prev, userMsg])
    const promptToSend = draft
    const attachedImage = pendingImage
    
    setDraft("")
    setPendingImage(null)

    if (isCascadeMode) {
      await runCascadeCollaboration(promptToSend)
    } else {
      setIsStreaming(true)
      setStreamingText("")

      let accumulated = ""
      try {
        // Construct visual history payload — map 'text' to 'content' for the API
        const payloadMessages = messages.concat(userMsg).map(m => {
          if (m.image) {
            return { role: m.role, content: m.text, image: m.image }
          }
          return { role: m.role, content: m.text }
        })

        await callGeminiAPIStream(
          payloadMessages,
          currentAgentInfo.prompt + DIAGRAM_INSTRUCTION + "\nIf an image is attached, analyze its visual content, UI wireframe, flow, or details thoroughly and report findings.\nAlways provide thorough, detailed, professional-grade responses. Never give short or vague answers.",
          (chunk) => {
            accumulated += chunk
            setStreamingText(accumulated)
          },
          () => {
            setMessages(prev => [...prev, { role: 'assistant', agent: activeAgent, text: accumulated, ts: Date.now() }])
            setIsStreaming(false)
            setStreamingText("")
          }
        )
      } catch (err) {
        setIsStreaming(false)
        console.error(err)
      }
    }
  }

  return (
    <div className="h-full flex flex-col bg-transparent relative overflow-hidden">
      
      {/* ══ AGENT PULSE BAR ═════════════════════════════════════════════════ */}
      <div className="px-6 py-3 border-b border-white/5 flex flex-col lg:flex-row lg:items-center lg:justify-between bg-white/[0.01] gap-3 flex-shrink-0">
         <div className="flex flex-wrap items-center gap-3">
            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Neural Agent Roster:</span>
            <div className="flex items-center gap-2 overflow-x-auto py-1 custom-scroll max-w-[calc(100vw-350px)]">
              {AGENTS.map(agent => (
                <button 
                  key={agent.id}
                  onClick={() => { setActiveAgent(agent.id); setIsCascadeMode(false); }}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border flex items-center gap-2 flex-shrink-0",
                    activeAgent === agent.id && !isCascadeMode
                      ? `bg-indigo-500/10 border-indigo-500/30 text-indigo-400 shadow-glow-indigo ring-1 ring-indigo-500/30`
                      : "border-white/5 bg-white/[0.01] text-slate-500 hover:text-slate-300"
                  )}
                >
                  <span className={cn("h-2 w-2 rounded-full", agent.color, activeAgent === agent.id && !isCascadeMode && "animate-pulse")} />
                  <span>{agent.name}</span>
                </button>
              ))}
            </div>
         </div>
         <div className="flex items-center gap-4 flex-shrink-0">
            {/* Cascade Mode Toggle */}
            <button 
              onClick={() => { setIsCascadeMode(!isCascadeMode); if (!isCascadeMode) setActiveAgent(""); }}
              className={cn(
                "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border flex items-center gap-1.5 transition-all",
                isCascadeMode ? "bg-indigo-500 border-indigo-500 text-white shadow-glow-indigo" : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
              )}
            >
              <Network size={12} /> Cascade Mode
            </button>
            <div className="flex items-center gap-2">
               <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
               <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Neural OK</span>
            </div>
         </div>
      </div>

      {/* ══ CHAT AREA ═══════════════════════════════════════════════════════ */}
      <div className="flex-1 overflow-y-auto px-6 py-8 space-y-8 custom-scroll">
         {/* Empty State */}
         {messages.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 max-w-2xl mx-auto space-y-6 my-12">
              <div className="h-16 w-16 rounded-[24px] bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-glow-indigo animate-bounce-slow">
                <Bot size={32} className="text-white animate-pulse" />
              </div>
              <div>
                <h3 className="text-2xl font-black text-white tracking-tight">Nexus AI Workspace</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Multi-Agent Delivery Co-Pilot</p>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed font-medium">
                Consult individual specialist agents for target queries, or toggle **Cascade Mode** to orchestrate a collaborative plan across Product, Architecture, QA, and Project Management.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full pt-4">
                {[
                  { label: "Milestone Roadmap", prompt: "Can you design a 6-sprint delivery roadmap for a payment gateway integration?" },
                  { label: "Draft PRD Stories", prompt: "Write user stories and Gherkin criteria for user login authentication." },
                  { label: "System Design Schema", prompt: "Create a database schema with erDiagram for inventory management." },
                  { label: "QA Test Plan Matrix", prompt: "Formulate test cases for a multi-tenant subscription flow." }
                ].map((starter, i) => (
                  <button 
                    key={i} 
                    onClick={() => setDraft(starter.prompt)}
                    className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/5 hover:border-indigo-500/20 text-left transition-all duration-300 group/starter"
                  >
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1 group-hover/starter:text-indigo-300">{starter.label}</p>
                    <p className="text-[12px] text-slate-500 group-hover/starter:text-slate-300 font-semibold line-clamp-2">{starter.prompt}</p>
                  </button>
                ))}
              </div>
            </div>
         )}

         {messages.map((m, idx) => {
            const isUser = m.role === 'user'
            const agentInfo = AGENTS.find(a => a.id === m.agent)
            return (
              <div key={idx} className={cn("flex items-start gap-4 max-w-5xl mx-auto group/bubble relative", isUser ? 'flex-row-reverse' : '')}>
                 <div className={cn(
                   "h-9 w-9 rounded-xl flex-shrink-0 flex items-center justify-center font-black text-xs shadow-md border",
                   isUser ? 'bg-slate-800 border-white/10 text-slate-300' : `${agentInfo?.color || 'bg-indigo-600'} border-transparent text-white`
                 )}>
                   {isUser ? 'U' : (m.agent || 'AI')}
                 </div>
                 
                 <div className={cn("flex-1 min-w-0 space-y-1.5 relative", isUser ? 'text-right' : 'text-left')}>
                    <div className={cn(
                      "p-5 rounded-[24px] break-words text-slate-300 font-medium leading-relaxed overflow-hidden relative group/inner border border-white/5",
                      isUser ? 'bg-white/5 ml-20 rounded-tr-[4px]' : 'enterprise-glass mr-20 rounded-tl-[4px]'
                    )}>
                       {/* Attached Multimodal Image inside chat bubble */}
                       {m.image && (
                         <div className={cn("mb-4 overflow-hidden rounded-xl border border-white/10 max-w-sm", isUser ? "ml-auto" : "mr-auto")}>
                           <img src={m.image} alt="Uploaded attachment" className="w-full object-cover max-h-48" />
                         </div>
                       )}
                       
                       <ReactMarkdown
                         components={{
                           code({ node, inline, className, children, ...props }) {
                             const match = /language-(\w+)/.exec(className || '')
                             const isMermaid = match && match[1] === 'mermaid'
                             const codeString = String(children).replace(/\n$/, '')
                             
                             if (isMermaid) {
                               return <MermaidRenderer chart={codeString} />
                             }
                             
                             if (!inline && match) {
                               const lang = match[1]
                               return (
                                 <div className="my-4 rounded-2xl overflow-hidden border border-white/10 bg-[#03040b]/90 font-mono text-xs text-slate-300 text-left">
                                   <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-white/[0.02]">
                                     <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{lang}</span>
                                     <button 
                                       onClick={() => navigator.clipboard.writeText(codeString)}
                                       className="flex items-center gap-1 text-[9px] font-bold text-slate-500 hover:text-slate-300 transition-colors uppercase"
                                     >
                                       <Copy size={10} /> Copy
                                     </button>
                                   </div>
                                   <pre className="p-4 overflow-x-auto custom-scroll leading-relaxed whitespace-pre">
                                     <code>{codeString}</code>
                                   </pre>
                                 </div>
                               )
                             }
                             
                             return (
                               <code className={cn("px-1.5 py-0.5 rounded-md bg-white/5 border border-white/5 text-indigo-400 font-mono text-xs", className)} {...props}>
                                 {children}
                               </code>
                             )
                           }
                         }}
                       >
                         {m.text}
                       </ReactMarkdown>

                       {/* Hover Actions */}
                       <div className={cn(
                         "absolute top-4 right-4 flex gap-1.5 opacity-0 group-hover/bubble:opacity-100 transition-opacity duration-300 z-10",
                         isUser && "left-4 right-auto"
                       )}>
                         <button 
                           onClick={() => handleCopyMessage(m.text, idx)}
                           className="p-1.5 rounded-lg bg-black/60 border border-white/10 text-slate-400 hover:text-white transition-colors"
                           title="Copy content"
                         >
                           {copiedMsgId === idx ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                         </button>
                         {!isUser && (
                           <button 
                             onClick={() => setDraft(messages[idx - 1]?.text || "")}
                             className="p-1.5 rounded-lg bg-black/60 border border-white/10 text-slate-400 hover:text-white transition-colors"
                             title="Load prompt to input"
                           >
                             <RotateCcw size={12} />
                           </button>
                         )}
                       </div>
                    </div>
                    
                    <div className="flex items-center gap-2 px-2 text-[9px] font-black text-slate-600 uppercase tracking-wider">
                       {!isUser && <span className={cn(agentInfo?.text || 'text-indigo-400')}>{agentInfo?.name || 'AI Assistant'}</span>}
                       <span>{new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                 </div>
              </div>
            )
          })}

         {/* Typing/Streaming indicator */}
         {isStreaming && !isCascadeMode && (
           <div className="flex items-start gap-4 max-w-5xl mx-auto">
              <div className={cn(
                "h-9 w-9 rounded-xl flex-shrink-0 flex items-center justify-center text-white font-black text-xs border border-transparent shadow-md",
                currentAgentInfo.color
              )}>
                 {activeAgent}
              </div>
              <div className="flex-1 enterprise-glass p-5 rounded-[24px] mr-20 border border-indigo-500/10 relative overflow-hidden rounded-tl-[4px]">
                 {streamingText ? (
                   <div className="prose prose-invert prose-sm max-w-none text-slate-300 leading-relaxed font-medium">
                      <ReactMarkdown
                        components={{
                          code({ node, inline, className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || '')
                            const isMermaid = match && match[1] === 'mermaid'
                            const codeString = String(children).replace(/\n$/, '')
                            
                            if (isMermaid) {
                              return <MermaidRenderer chart={codeString} />
                            }
                            
                            if (!inline && match) {
                              const lang = match[1]
                              return (
                                <div className="my-4 rounded-2xl overflow-hidden border border-white/10 bg-[#03040b]/90 font-mono text-xs text-slate-300 text-left">
                                  <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-white/[0.02]">
                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{lang}</span>
                                    <button 
                                      onClick={() => navigator.clipboard.writeText(codeString)}
                                      className="flex items-center gap-1 text-[9px] font-bold text-slate-500 hover:text-slate-300 transition-colors uppercase"
                                    >
                                      <Copy size={10} /> Copy
                                    </button>
                                  </div>
                                  <pre className="p-4 overflow-x-auto custom-scroll leading-relaxed whitespace-pre">
                                    <code>{codeString}</code>
                                  </pre>
                                </div>
                              )
                            }
                            
                            return (
                              <code className={cn("px-1.5 py-0.5 rounded-md bg-white/5 border border-white/5 text-indigo-400 font-mono text-xs", className)} {...props}>
                                {children}
                              </code>
                            )
                          }
                        }}
                      >
                        {streamingText}
                      </ReactMarkdown>
                      <span className="inline-block h-3.5 w-1 bg-indigo-500 ml-1 animate-pulse" />
                   </div>
                 ) : (
                   <div className="flex items-center gap-1.5 py-1.5">
                     <span className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                     <span className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                     <span className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                   </div>
                 )}
              </div>
           </div>
         )}

         {/* Cascade Mode Orchestration Indicators */}
         {isStreaming && isCascadeMode && (
           <div className="max-w-5xl mx-auto p-6 rounded-3xl enterprise-glass border border-indigo-500/20 bg-indigo-500/5 space-y-5">
             <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
               <div className="flex items-center gap-3">
                 <div className="h-8 w-8 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                   <Cpu size={16} className="animate-spin-slow" />
                 </div>
                 <div>
                   <span className="text-xs font-black text-white uppercase tracking-widest">Multi-Agent Cascade Collaboration</span>
                   <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">Orchestrating end-to-end delivery package</p>
                 </div>
               </div>
               <span className="text-[10px] font-black text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20 uppercase tracking-widest">
                 Est. Time: ~45s
               </span>
             </div>
             
             {/* Progress Bar */}
             <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden relative">
               <motion.div 
                 className="absolute left-0 top-0 bottom-0 bg-indigo-500"
                 animate={{
                   width: 
                     cascadeStep === 'BA' ? '25%' : 
                     cascadeStep === 'SA' ? '50%' : 
                     cascadeStep === 'QA' ? '75%' : 
                     cascadeStep === 'PM' ? '100%' : '0%'
                 }}
                 transition={{ duration: 0.5 }}
               />
             </div>
             
             <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
               {[
                 { step: 'BA', label: 'Business Analyst', desc: 'Drafting BRD & Stories' },
                 { step: 'SA', label: 'Tech Architect', desc: 'Designing DB & API Schema' },
                 { step: 'QA', label: 'QA Engineer', desc: 'Structuring Test Cases' },
                 { step: 'PM', label: 'Project Manager', desc: 'Synthesizing Roadmap' }
               ].map(item => {
                 const isDone = ['BA', 'SA', 'QA', 'PM'].indexOf(item.step) < ['BA', 'SA', 'QA', 'PM'].indexOf(cascadeStep)
                 const isActive = cascadeStep === item.step
                 return (
                   <div 
                     key={item.step} 
                     className={cn(
                       "p-3 rounded-2xl border transition-all text-left",
                       isActive ? "bg-indigo-500/10 border-indigo-500/40 shadow-glow-indigo animate-pulse" :
                       isDone ? "bg-emerald-500/5 border-emerald-500/20 opacity-80" : "bg-white/[0.01] border-white/5 opacity-40"
                     )}
                   >
                     <p className="text-[11px] font-black text-white flex items-center justify-between">
                       {item.label}
                       {isDone && <Check size={12} className="text-emerald-400" />}
                     </p>
                     <p className="text-[9px] text-slate-500 font-bold uppercase mt-1 tracking-tight truncate">{item.desc}</p>
                   </div>
                 )
               })}
             </div>
           </div>
         )}
         <div ref={messagesEndRef} />
      </div>

      {/* ══ INPUT CENTER ════════════════════════════════════════════════════ */}
      <div className="p-6 relative z-50 bg-gradient-to-t from-[#03040b] to-transparent flex-shrink-0">
         {/* Pending Image Thumbnail */}
         {pendingImage && (
           <div className="max-w-4xl mx-auto mb-4 p-2 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={pendingImage} alt="Attachment thumbnail" className="h-12 w-12 rounded-xl object-cover border border-white/10" />
                <div>
                  <p className="text-xs font-bold text-white">Attached Image</p>
                  <p className="text-[10px] text-slate-500 font-medium">Ready to analyze</p>
                </div>
              </div>
              <button 
                onClick={() => setPendingImage(null)}
                className="h-8 w-8 rounded-lg bg-white/5 hover:bg-rose-500 hover:text-white flex items-center justify-center text-slate-400 transition-all"
              >
                <X size={16} />
              </button>
           </div>
         )}

         <div className="max-w-4xl mx-auto p-2 rounded-[28px] enterprise-glass border border-white/10 focus-within:border-indigo-500/40 transition-all shadow-2xl">
            <div className="flex items-end gap-2 p-2">
               {/* Hidden Image Input */}
               <input 
                 type="file" 
                 ref={fileInputRef} 
                 onChange={handleImageUpload} 
                 accept="image/*" 
                 className="hidden" 
               />
               <button 
                 onClick={() => fileInputRef.current?.click()}
                 className="p-3 rounded-xl hover:bg-white/5 text-slate-500 hover:text-indigo-400 transition-all"
               >
                  <ImageIcon size={18} />
               </button>
               <textarea 
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder={isCascadeMode ? "Trigger Multi-Agent Cascade planning..." : `Consult Nexus ${currentAgentInfo.name} Agent...`}
                  className="flex-1 bg-transparent border-none outline-none py-2.5 text-[14px] font-medium text-white placeholder:text-slate-600 resize-none max-h-[120px]"
                  rows={1}
               />
               <button 
                  onClick={sendMessage}
                  disabled={isStreaming}
                  className="h-11 w-11 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-glow-indigo transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
               >
                  <Send size={16} />
               </button>
            </div>
            {/* Quick Prompts */}
            <div className="px-3 pb-2 flex gap-2 overflow-x-auto custom-scroll">
               {isCascadeMode ? (
                 ['Plan E-Commerce App', 'Plan Analytics Dashboard', 'Plan Auth Gateway'].map(action => (
                   <button 
                     key={action} 
                     onClick={() => setDraft(`We need to design and plan a ${action.toLowerCase()}.`)}
                     className="px-2.5 py-1 rounded-lg border border-white/5 bg-white/[0.01] text-[9px] font-black text-slate-500 uppercase tracking-widest hover:text-indigo-400 hover:border-indigo-500/20 transition-all whitespace-nowrap"
                   >
                      {action}
                   </button>
                 ))
               ) : (
                 ['Milestone Breakdown', 'Requirements BRD', 'Tech Stack Choice', 'Deployment Strategy'].map(action => (
                   <button 
                     key={action} 
                     onClick={() => setDraft(`Can you provide a ${action.toLowerCase()}?`)}
                     className="px-2.5 py-1 rounded-lg border border-white/5 bg-white/[0.01] text-[9px] font-black text-slate-500 uppercase tracking-widest hover:text-indigo-400 hover:border-indigo-500/20 transition-all whitespace-nowrap"
                   >
                      {action}
                   </button>
                 ))
               )}
            </div>
         </div>
      </div>

    </div>
  )
}
