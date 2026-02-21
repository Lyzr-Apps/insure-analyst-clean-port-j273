'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
// Card components available but using custom GlassCard for this theme
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import {
  RiShieldCheckLine,
  RiHeartPulseLine,
  RiMoneyDollarCircleLine,
  RiUserLine,
  RiAddLine,
  RiDeleteBinLine,
  RiSendPlaneFill,
  RiRefreshLine,
  RiSearchLine,
  RiStarLine,
  RiCheckboxCircleLine,
  RiInformationLine,
  RiTeamLine,
  RiMapPinLine,
  RiHospitalLine,
  RiLoader4Line,
  RiFileListLine,
  RiCloseLine,
  RiChat3Line,
  RiAwardLine,
  RiPriceTag3Line,
  RiPercentLine,
  RiMentalHealthLine,
  RiPlantLine,
  RiGlobalLine,
  RiSunLine,
  RiStethoscopeLine,
  RiRobot2Line
} from 'react-icons/ri'

// ============================================================
// CONSTANTS
// ============================================================
const MANAGER_AGENT_ID = '699961cfdeebc613f15864ee'

const PRE_EXISTING_CONDITIONS = [
  'Diabetes', 'Hypertension', 'Thyroid', 'Heart Disease', 'Asthma', 'None', 'Other'
]

const COVERAGE_TYPES = ['Individual', 'Family Floater', 'Senior Citizen']

const RELATIONSHIPS = ['Self', 'Spouse', 'Children', 'Parents']

const COVERAGE_PRIORITIES = [
  { label: 'Maternity', icon: RiHeartPulseLine },
  { label: 'Critical Illness', icon: RiStethoscopeLine },
  { label: 'OPD', icon: RiHospitalLine },
  { label: 'Daycare Procedures', icon: RiSunLine },
  { label: 'Mental Health', icon: RiMentalHealthLine },
  { label: 'AYUSH', icon: RiPlantLine },
  { label: 'International Coverage', icon: RiGlobalLine },
]

const INDIAN_CITIES = [
  'Delhi', 'Mumbai', 'Bangalore', 'Chennai', 'Kolkata',
  'Hyderabad', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow',
  'Chandigarh', 'Kochi', 'Indore', 'Patna', 'Bhopal',
  'Nagpur', 'Surat', 'Visakhapatnam', 'Coimbatore', 'Guwahati'
]

const SAMPLE_FAMILY_MEMBERS = [
  { relationship: 'Self', age: '32' },
  { relationship: 'Spouse', age: '30' },
  { relationship: 'Children', age: '5' },
]

const SAMPLE_RESULT = {
  best_match_insurer: 'HDFC ERGO Health Insurance',
  best_match_plan: 'Optima Secure - Plan B',
  estimated_premium: '18,500 per annum',
  claim_settlement_ratio: '97.2%',
  coverage_highlights: 'No Room Rent Capping, Restore Benefit (100% sum insured restored), Pre and Post Hospitalization (60/180 days), Daycare Procedures (590+), AYUSH treatment covered, Annual Health Check-up, Maternity Cover (optional add-on)',
  justification: 'Based on your profile as a young family in Bangalore with no pre-existing conditions, HDFC ERGO Optima Secure provides the best value proposition. The plan offers a comprehensive 10 lakh sum insured with a restore benefit that effectively doubles your coverage. The 97.2% claim settlement ratio is among the highest in the industry, ensuring reliability when you need it most. The plan covers 590+ daycare procedures and has no room rent capping, which is crucial in Bangalore where hospital costs are high. The network includes all major hospitals in Bangalore including Manipal, Apollo, and Fortis. Your premium of approximately Rs 18,500 falls well within your budget of Rs 25,000, leaving room for add-ons like maternity cover.',
  alternatives: '**1. Star Health - Comprehensive Plan:** Premium: Rs 16,200. Claim ratio: 65.5%. Wider hospital network but lower claim settlement ratio. Better for those prioritizing network reach over claim reliability.\n\n**2. Care Health - Care Advantage:** Premium: Rs 17,800. Claim ratio: 89.4%. Competitive pricing with good coverage. Includes unlimited automatic restore but slightly fewer daycare procedures (530+).\n\n**3. Niva Bupa - Health Companion:** Premium: Rs 19,100. Claim ratio: 91.3%. Strong OPD benefits and wellness program. Higher premium but includes complimentary OPD cover worth Rs 5,000.',
  follow_up_context: 'User is a young family in Bangalore looking for comprehensive health coverage within Rs 25,000 budget. Recommended HDFC ERGO Optima Secure.'
}

// ============================================================
// TYPES
// ============================================================
interface FamilyMember {
  relationship: string
  age: string
}

interface ChatMessage {
  role: 'user' | 'agent'
  content: string
  timestamp: string
}

interface RecommendationData {
  best_match_insurer: string
  best_match_plan: string
  estimated_premium: string
  claim_settlement_ratio: string
  coverage_highlights: string
  justification: string
  alternatives: string
  follow_up_context: string
}

// ============================================================
// HELPER: Generate UUID
// ============================================================
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// ============================================================
// HELPER: Format INR
// ============================================================
function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(value)
}

// ============================================================
// HELPER: Render Markdown
// ============================================================
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm leading-relaxed">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ============================================================
// ERROR BOUNDARY
// ============================================================
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// CHIP COMPONENT
// ============================================================
function Chip({
  label,
  selected,
  onClick,
  icon: Icon,
  removable,
  onRemove,
}: {
  label: string
  selected: boolean
  onClick: () => void
  icon?: React.ComponentType<{ className?: string }>
  removable?: boolean
  onRemove?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 border',
        selected
          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
          : 'bg-secondary/60 text-secondary-foreground border-border hover:bg-secondary hover:border-primary/30'
      )}
    >
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}
      {removable && onRemove && (
        <span
          role="button"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          className="ml-0.5 hover:opacity-70"
        >
          <RiCloseLine className="w-3.5 h-3.5" />
        </span>
      )}
    </button>
  )
}

// ============================================================
// GLASS CARD WRAPPER
// ============================================================
function GlassCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-[0.875rem] border border-white/20 shadow-md',
        className
      )}
      style={{
        background: 'rgba(255,255,255,0.75)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
      }}
    >
      {children}
    </div>
  )
}

// ============================================================
// LOADING SKELETON
// ============================================================
function ResultSkeleton() {
  return (
    <div className="space-y-6">
      <GlassCard className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Skeleton className="h-16 rounded-lg" />
          <Skeleton className="h-16 rounded-lg" />
        </div>
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-5/6 mb-2" />
        <Skeleton className="h-4 w-4/6 mb-4" />
        <div className="flex gap-2 flex-wrap">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
      </GlassCard>
      <div className="space-y-3">
        <Skeleton className="h-5 w-36" />
        <div className="grid grid-cols-1 gap-3">
          <Skeleton className="h-24 rounded-lg" />
          <Skeleton className="h-24 rounded-lg" />
        </div>
      </div>
    </div>
  )
}

// ============================================================
// ALTERNATIVE CARD PARSER
// ============================================================
function parseAlternatives(text: string): Array<{ title: string; details: string }> {
  if (!text) return []
  const blocks = text.split(/\n\n+/)
  const results: Array<{ title: string; details: string }> = []
  for (const block of blocks) {
    const trimmed = block.trim()
    if (!trimmed) continue
    const boldMatch = trimmed.match(/^\*\*(\d+\.?\s*[^*]+)\*\*[:\s]*(.*)$/s)
    if (boldMatch) {
      results.push({
        title: boldMatch[1].replace(/^\d+\.?\s*/, '').trim(),
        details: boldMatch[2].trim(),
      })
    } else {
      const numberedMatch = trimmed.match(/^(\d+\.?\s*)(.+)/s)
      if (numberedMatch) {
        const rest = numberedMatch[2]
        const colonIdx = rest.indexOf(':')
        if (colonIdx > 0 && colonIdx < 60) {
          results.push({
            title: rest.slice(0, colonIdx).replace(/\*\*/g, '').trim(),
            details: rest.slice(colonIdx + 1).replace(/\*\*/g, '').trim(),
          })
        } else {
          results.push({ title: '', details: rest.replace(/\*\*/g, '').trim() })
        }
      } else {
        results.push({ title: '', details: trimmed.replace(/\*\*/g, '').trim() })
      }
    }
  }
  return results
}

// ============================================================
// PARSE COVERAGE HIGHLIGHTS
// ============================================================
function parseCoverageHighlights(text: string): string[] {
  if (!text) return []
  return text
    .split(/,\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
}

// ============================================================
// PARSE CLAIM RATIO TO NUMBER
// ============================================================
function parseClaimRatio(text: string): number {
  if (!text) return 0
  const match = text.match(/([\d.]+)/)
  return match ? parseFloat(match[1]) : 0
}

// ============================================================
// SECTION HEADING
// ============================================================
function SectionHeading({ icon: Icon, title }: { icon: React.ComponentType<{ className?: string }>; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
    </div>
  )
}

// ============================================================
// MAIN PAGE COMPONENT
// ============================================================
export default function Page() {
  // --- Form state ---
  const [conditions, setConditions] = useState<string[]>([])
  const [otherCondition, setOtherCondition] = useState('')
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([
    { relationship: 'Self', age: '' },
  ])
  const [coverageType, setCoverageType] = useState('')
  const [selectedRelationships, setSelectedRelationships] = useState<string[]>(['Self'])
  const [budget, setBudget] = useState(25000)
  const [flexibleBudget, setFlexibleBudget] = useState(false)
  const [priorities, setPriorities] = useState<string[]>([])
  const [city, setCity] = useState('')
  const [preferredHospitals, setPreferredHospitals] = useState('')

  // --- Result state ---
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<RecommendationData | null>(null)
  const [error, setError] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // --- Chat state ---
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  // --- Session ---
  const [sessionId, setSessionId] = useState('')

  // --- Sample data ---
  const [sampleMode, setSampleMode] = useState(false)

  // --- Validation errors ---
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  // --- Refs ---
  const chatEndRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  // --- Scroll chat to bottom ---
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  // --- Sample data toggle ---
  useEffect(() => {
    if (sampleMode) {
      setConditions(['None'])
      setFamilyMembers(SAMPLE_FAMILY_MEMBERS)
      setSelectedRelationships(['Self', 'Spouse', 'Children'])
      setCoverageType('Family Floater')
      setBudget(25000)
      setFlexibleBudget(false)
      setPriorities(['Maternity', 'Daycare Procedures'])
      setCity('Bangalore')
      setPreferredHospitals('Apollo, Manipal Hospital')
      setResult(SAMPLE_RESULT)
      setError('')
      setChatMessages([
        {
          role: 'user',
          content: 'Does this plan cover pre-existing conditions after a waiting period?',
          timestamp: '10:32 AM',
        },
        {
          role: 'agent',
          content: 'Yes, HDFC ERGO Optima Secure covers pre-existing conditions after a waiting period of **3 years** from the date of policy inception. This is standard across most health insurance plans in India as per IRDAI guidelines. Since you have indicated no pre-existing conditions currently, this waiting period will not be a concern for immediate claims. However, it is good to know for future reference.',
          timestamp: '10:33 AM',
        },
      ])
    } else {
      setConditions([])
      setOtherCondition('')
      setFamilyMembers([{ relationship: 'Self', age: '' }])
      setSelectedRelationships(['Self'])
      setCoverageType('')
      setBudget(25000)
      setFlexibleBudget(false)
      setPriorities([])
      setCity('')
      setPreferredHospitals('')
      setResult(null)
      setError('')
      setChatMessages([])
      setSessionId('')
    }
    setValidationErrors({})
  }, [sampleMode])

  // --- Toggle condition ---
  const toggleCondition = useCallback((cond: string) => {
    setConditions((prev) => {
      if (cond === 'None') {
        return prev.includes('None') ? [] : ['None']
      }
      const filtered = prev.filter((c) => c !== 'None')
      return filtered.includes(cond)
        ? filtered.filter((c) => c !== cond)
        : [...filtered, cond]
    })
  }, [])

  // --- Toggle priority ---
  const togglePriority = useCallback((priority: string) => {
    setPriorities((prev) =>
      prev.includes(priority)
        ? prev.filter((p) => p !== priority)
        : [...prev, priority]
    )
  }, [])

  // --- Toggle relationship ---
  const toggleRelationship = useCallback((rel: string) => {
    setSelectedRelationships((prev) =>
      prev.includes(rel) ? prev.filter((r) => r !== rel) : [...prev, rel]
    )
  }, [])

  // --- Add family member ---
  const addFamilyMember = useCallback(() => {
    setFamilyMembers((prev) => [...prev, { relationship: '', age: '' }])
  }, [])

  // --- Remove family member ---
  const removeFamilyMember = useCallback((index: number) => {
    setFamilyMembers((prev) => prev.filter((_, i) => i !== index))
  }, [])

  // --- Update family member ---
  const updateFamilyMember = useCallback(
    (index: number, field: keyof FamilyMember, value: string) => {
      setFamilyMembers((prev) =>
        prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
      )
    },
    []
  )

  // --- Validate form ---
  const validateForm = useCallback((): boolean => {
    const errors: Record<string, string> = {}
    const validMembers = familyMembers.filter(
      (m) => m.age && parseInt(m.age, 10) > 0
    )
    if (validMembers.length === 0) {
      errors.familyMembers = 'At least one family member with a valid age is required'
    }
    if (!coverageType) {
      errors.coverageType = 'Please select a coverage type'
    }
    if (budget <= 0) {
      errors.budget = 'Budget must be greater than 0'
    }
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }, [familyMembers, coverageType, budget])

  // --- Submit form ---
  const handleSubmit = useCallback(async () => {
    if (!validateForm()) return

    setLoading(true)
    setError('')
    setResult(null)
    setChatMessages([])

    const newSessionId = generateUUID()
    setSessionId(newSessionId)
    setActiveAgentId(MANAGER_AGENT_ID)

    const validMembers = familyMembers.filter(
      (m) => m.age && parseInt(m.age, 10) > 0
    )

    const message = `I need a health insurance recommendation with these requirements:

**Health Profile:**
- Pre-existing conditions: ${conditions.length > 0 ? conditions.join(', ') : 'None'}${conditions.includes('Other') && otherCondition ? ` (${otherCondition})` : ''}
- Family members: ${validMembers.map((m) => `${m.relationship || 'Member'} (Age: ${m.age})`).join(', ')}

**Coverage Type:** ${coverageType}

**Budget:**
- Annual premium budget: Rs ${formatINR(budget)}
- Budget flexibility: ${flexibleBudget ? 'Flexible' : 'Fixed'}

**Coverage Priorities:** ${priorities.length > 0 ? priorities.join(', ') : 'General coverage'}

**Location:**
- City: ${city || 'Any'}
- Preferred hospitals: ${preferredHospitals || 'No preference'}

Please analyze all major Indian health insurers and recommend the single best-match insurer with a detailed justification and comparison to 2-3 alternatives.`

    try {
      const res = await callAIAgent(message, MANAGER_AGENT_ID, {
        session_id: newSessionId,
      })

      if (res.success) {
        const data = res?.response?.result
        if (data) {
          const recommendation: RecommendationData = {
            best_match_insurer: typeof data?.best_match_insurer === 'string' ? data.best_match_insurer : String(data?.best_match_insurer ?? ''),
            best_match_plan: typeof data?.best_match_plan === 'string' ? data.best_match_plan : String(data?.best_match_plan ?? ''),
            estimated_premium: typeof data?.estimated_premium === 'string' ? data.estimated_premium : String(data?.estimated_premium ?? ''),
            claim_settlement_ratio: typeof data?.claim_settlement_ratio === 'string' ? data.claim_settlement_ratio : String(data?.claim_settlement_ratio ?? ''),
            coverage_highlights: typeof data?.coverage_highlights === 'string' ? data.coverage_highlights : String(data?.coverage_highlights ?? ''),
            justification: typeof data?.justification === 'string' ? data.justification : String(data?.justification ?? ''),
            alternatives: typeof data?.alternatives === 'string' ? data.alternatives : String(data?.alternatives ?? ''),
            follow_up_context: typeof data?.follow_up_context === 'string' ? data.follow_up_context : String(data?.follow_up_context ?? ''),
          }
          setResult(recommendation)
        } else {
          const messageText = res?.response?.message ?? ''
          if (messageText) {
            setResult({
              best_match_insurer: '',
              best_match_plan: '',
              estimated_premium: '',
              claim_settlement_ratio: '',
              coverage_highlights: '',
              justification: messageText,
              alternatives: '',
              follow_up_context: '',
            })
          } else {
            setError('Received an unexpected response format. Please try again.')
          }
        }
      } else {
        setError(res?.error ?? 'Failed to get recommendation. Please try again.')
      }
    } catch (err) {
      setError('A network error occurred. Please check your connection and try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [familyMembers, conditions, otherCondition, coverageType, budget, flexibleBudget, priorities, city, preferredHospitals, validateForm])

  // --- Send chat message ---
  const handleChatSend = useCallback(async () => {
    const trimmed = chatInput.trim()
    if (!trimmed || chatLoading) return

    const now = new Date()
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })

    setChatMessages((prev) => [
      ...prev,
      { role: 'user', content: trimmed, timestamp: timeStr },
    ])
    setChatInput('')
    setChatLoading(true)
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const res = await callAIAgent(trimmed, MANAGER_AGENT_ID, {
        session_id: sessionId,
      })

      const replyTime = new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })

      if (res.success) {
        const data = res?.response?.result
        let responseText = ''
        if (data?.justification) {
          responseText = String(data.justification)
        } else if (data?.text) {
          responseText = String(data.text)
        } else if (data?.message) {
          responseText = String(data.message)
        } else if (res?.response?.message) {
          responseText = String(res.response.message)
        } else if (typeof data === 'string') {
          responseText = data
        } else if (data) {
          const parts: string[] = []
          if (data.best_match_insurer) parts.push(`**Recommended Insurer:** ${data.best_match_insurer}`)
          if (data.best_match_plan) parts.push(`**Plan:** ${data.best_match_plan}`)
          if (data.estimated_premium) parts.push(`**Premium:** ${data.estimated_premium}`)
          if (data.justification) parts.push(String(data.justification))
          responseText = parts.length > 0 ? parts.join('\n\n') : 'I processed your request. Please let me know if you have any other questions.'
        }
        if (!responseText) {
          responseText = 'I received your question. Could you please rephrase or provide more details?'
        }
        setChatMessages((prev) => [
          ...prev,
          { role: 'agent', content: responseText, timestamp: replyTime },
        ])
      } else {
        setChatMessages((prev) => [
          ...prev,
          {
            role: 'agent',
            content: 'I encountered an issue processing your request. Please try again.',
            timestamp: replyTime,
          },
        ])
      }
    } catch {
      const errTime = new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'agent',
          content: 'A network error occurred. Please try again.',
          timestamp: errTime,
        },
      ])
    } finally {
      setChatLoading(false)
      setActiveAgentId(null)
    }
  }, [chatInput, chatLoading, sessionId])

  // --- Start over ---
  const handleStartOver = useCallback(() => {
    setResult(null)
    setError('')
    setChatMessages([])
    setSessionId('')
    setActiveAgentId(null)
    setValidationErrors({})
    setSampleMode(false)
    setConditions([])
    setOtherCondition('')
    setFamilyMembers([{ relationship: 'Self', age: '' }])
    setSelectedRelationships(['Self'])
    setCoverageType('')
    setBudget(25000)
    setFlexibleBudget(false)
    setPriorities([])
    setCity('')
    setPreferredHospitals('')
  }, [])

  // --- Claim ratio value ---
  const claimRatioNum = result ? parseClaimRatio(result.claim_settlement_ratio) : 0
  const highlights = result ? parseCoverageHighlights(result.coverage_highlights) : []
  const alternatives = result ? parseAlternatives(result.alternatives) : []

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans" style={{ background: 'linear-gradient(135deg, hsl(160 40% 94%) 0%, hsl(180 35% 93%) 30%, hsl(160 35% 95%) 60%, hsl(140 40% 94%) 100%)' }}>
        {/* ======== HEADER ======== */}
        <header className="sticky top-0 z-50 border-b border-border/50" style={{ background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <RiShieldCheckLine className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-semibold text-foreground tracking-tight">HealthMatch India</h1>
                <p className="text-xs text-muted-foreground">AI Health Insurance Advisor</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground hidden sm:block">Sample Data</Label>
              <Switch
                id="sample-toggle"
                checked={sampleMode}
                onCheckedChange={setSampleMode}
              />
            </div>
          </div>
        </header>

        {/* ======== MAIN CONTENT ======== */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 lg:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">
            {/* ======== LEFT PANEL: FORM (40%) ======== */}
            <div className="lg:col-span-2">
              <ScrollArea className="h-auto lg:h-[calc(100vh-7rem)]">
                <div className="space-y-5 pr-1 pb-4">
                  {/* --- Health Profile --- */}
                  <GlassCard className="p-5">
                    <SectionHeading icon={RiHeartPulseLine} title="Health Profile" />
                    <div className="space-y-4">
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Pre-existing Conditions</Label>
                        <div className="flex flex-wrap gap-2">
                          {PRE_EXISTING_CONDITIONS.map((cond) => (
                            <Chip
                              key={cond}
                              label={cond}
                              selected={conditions.includes(cond)}
                              onClick={() => toggleCondition(cond)}
                            />
                          ))}
                        </div>
                        {conditions.includes('Other') && (
                          <Input
                            className="mt-2"
                            placeholder="Specify condition..."
                            value={otherCondition}
                            onChange={(e) => setOtherCondition(e.target.value)}
                          />
                        )}
                      </div>

                      <Separator />

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-xs text-muted-foreground">Family Members</Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={addFamilyMember}
                            className="h-7 text-xs text-primary hover:text-primary"
                          >
                            <RiAddLine className="w-3.5 h-3.5 mr-1" />
                            Add
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {familyMembers.map((member, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <Select
                                value={member.relationship}
                                onValueChange={(val) => updateFamilyMember(idx, 'relationship', val)}
                              >
                                <SelectTrigger className="flex-1 h-9 text-sm bg-white/50">
                                  <SelectValue placeholder="Relationship" />
                                </SelectTrigger>
                                <SelectContent>
                                  {RELATIONSHIPS.map((rel) => (
                                    <SelectItem key={rel} value={rel}>{rel}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <Input
                                type="number"
                                placeholder="Age"
                                className="w-20 h-9 text-sm bg-white/50"
                                value={member.age}
                                onChange={(e) => updateFamilyMember(idx, 'age', e.target.value)}
                                min={0}
                                max={120}
                              />
                              {familyMembers.length > 1 && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-9 w-9 text-muted-foreground hover:text-destructive"
                                  onClick={() => removeFamilyMember(idx)}
                                >
                                  <RiDeleteBinLine className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                        {validationErrors.familyMembers && (
                          <p className="text-destructive text-xs mt-1">{validationErrors.familyMembers}</p>
                        )}
                      </div>
                    </div>
                  </GlassCard>

                  {/* --- Coverage Section --- */}
                  <GlassCard className="p-5">
                    <SectionHeading icon={RiTeamLine} title="Family Coverage" />
                    <div className="space-y-4">
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Coverage Type</Label>
                        <Select value={coverageType} onValueChange={setCoverageType}>
                          <SelectTrigger className="w-full h-9 text-sm bg-white/50">
                            <SelectValue placeholder="Select coverage type" />
                          </SelectTrigger>
                          <SelectContent>
                            {COVERAGE_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {validationErrors.coverageType && (
                          <p className="text-destructive text-xs mt-1">{validationErrors.coverageType}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Relationships Covered</Label>
                        <div className="flex flex-wrap gap-2">
                          {RELATIONSHIPS.map((rel) => (
                            <Chip
                              key={rel}
                              label={rel}
                              selected={selectedRelationships.includes(rel)}
                              onClick={() => toggleRelationship(rel)}
                              icon={RiUserLine}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </GlassCard>

                  {/* --- Budget Section --- */}
                  <GlassCard className="p-5">
                    <SectionHeading icon={RiMoneyDollarCircleLine} title="Budget" />
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-xs text-muted-foreground">Annual Premium Budget</Label>
                          <span className="text-sm font-semibold text-primary">
                            {budget >= 100000 ? `Rs ${formatINR(budget)}+` : `Rs ${formatINR(budget)}`}
                          </span>
                        </div>
                        <Slider
                          value={[budget]}
                          onValueChange={(val) => setBudget(Array.isArray(val) ? val[0] : budget)}
                          min={5000}
                          max={100000}
                          step={1000}
                          className="mb-2"
                        />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Rs 5,000</span>
                          <span>Rs 1,00,000+</span>
                        </div>
                        {validationErrors.budget && (
                          <p className="text-destructive text-xs mt-1">{validationErrors.budget}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">Flexible Budget</Label>
                        <Switch
                          checked={flexibleBudget}
                          onCheckedChange={setFlexibleBudget}
                        />
                      </div>
                    </div>
                  </GlassCard>

                  {/* --- Coverage Priorities --- */}
                  <GlassCard className="p-5">
                    <SectionHeading icon={RiStarLine} title="Coverage Priorities" />
                    <div className="flex flex-wrap gap-2">
                      {COVERAGE_PRIORITIES.map((p) => (
                        <Chip
                          key={p.label}
                          label={p.label}
                          selected={priorities.includes(p.label)}
                          onClick={() => togglePriority(p.label)}
                          icon={p.icon}
                        />
                      ))}
                    </div>
                  </GlassCard>

                  {/* --- Location --- */}
                  <GlassCard className="p-5">
                    <SectionHeading icon={RiMapPinLine} title="Location & Hospital Preferences" />
                    <div className="space-y-3">
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">City</Label>
                        <Select value={city} onValueChange={setCity}>
                          <SelectTrigger className="w-full h-9 text-sm bg-white/50">
                            <SelectValue placeholder="Select city" />
                          </SelectTrigger>
                          <SelectContent>
                            {INDIAN_CITIES.map((c) => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Preferred Hospitals (optional)</Label>
                        <Input
                          placeholder="e.g., Apollo, Fortis, Max"
                          className="h-9 text-sm bg-white/50"
                          value={preferredHospitals}
                          onChange={(e) => setPreferredHospitals(e.target.value)}
                        />
                      </div>
                    </div>
                  </GlassCard>

                  {/* --- CTA Button --- */}
                  <Button
                    className="w-full h-12 text-sm font-semibold rounded-xl shadow-md"
                    onClick={handleSubmit}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <RiLoader4Line className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing 30+ Indian health insurers...
                      </>
                    ) : (
                      <>
                        <RiSearchLine className="w-4 h-4 mr-2" />
                        Find My Insurer
                      </>
                    )}
                  </Button>
                </div>
              </ScrollArea>
            </div>

            {/* ======== RIGHT PANEL: RESULTS (60%) ======== */}
            <div className="lg:col-span-3" ref={resultsRef}>
              <ScrollArea className="h-auto lg:h-[calc(100vh-7rem)]">
                <div className="space-y-6 pr-1 pb-4">
                  {/* --- Loading State --- */}
                  {loading && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <RiLoader4Line className="w-4 h-4 animate-spin text-primary" />
                        Analyzing 30+ Indian health insurers...
                      </div>
                      <ResultSkeleton />
                    </div>
                  )}

                  {/* --- Error State --- */}
                  {error && !loading && (
                    <GlassCard className="p-6">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
                          <RiInformationLine className="w-5 h-5 text-destructive" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm mb-1">Unable to Get Recommendation</h3>
                          <p className="text-sm text-muted-foreground">{error}</p>
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-3"
                            onClick={handleSubmit}
                          >
                            <RiRefreshLine className="w-3.5 h-3.5 mr-1" />
                            Try Again
                          </Button>
                        </div>
                      </div>
                    </GlassCard>
                  )}

                  {/* --- Empty State --- */}
                  {!result && !loading && !error && (
                    <GlassCard className="p-8 sm:p-12">
                      <div className="text-center">
                        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                          <RiShieldCheckLine className="w-8 h-8 text-primary" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2 text-foreground">Find Your Perfect Health Plan</h3>
                        <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                          Fill in your health profile, family details, and budget on the left. Our AI advisor will analyze 30+ Indian health insurers to find the best match for you.
                        </p>
                        <div className="mt-6 flex items-center justify-center gap-6 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <RiCheckboxCircleLine className="w-4 h-4 text-primary" />
                            30+ Insurers
                          </div>
                          <div className="flex items-center gap-1.5">
                            <RiCheckboxCircleLine className="w-4 h-4 text-primary" />
                            Real-time Analysis
                          </div>
                          <div className="flex items-center gap-1.5">
                            <RiCheckboxCircleLine className="w-4 h-4 text-primary" />
                            Personalized
                          </div>
                        </div>
                      </div>
                    </GlassCard>
                  )}

                  {/* --- Result State --- */}
                  {result && !loading && (
                    <div className="space-y-5">
                      {/* Primary Recommendation */}
                      <GlassCard className="p-5 sm:p-6 border-primary/20">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center">
                              <RiAwardLine className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-bold text-foreground">
                                  {result.best_match_insurer || 'Recommended Insurer'}
                                </h2>
                                <RiShieldCheckLine className="w-5 h-5 text-primary flex-shrink-0" />
                              </div>
                              {result.best_match_plan && (
                                <p className="text-sm text-muted-foreground">{result.best_match_plan}</p>
                              )}
                            </div>
                          </div>
                          <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">Best Match</Badge>
                        </div>

                        {/* Key Metrics */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                          {result.estimated_premium && (
                            <div className="rounded-xl p-3 bg-amber-50/80 border border-amber-200/50">
                              <div className="flex items-center gap-2 mb-1">
                                <RiPriceTag3Line className="w-4 h-4 text-amber-600" />
                                <span className="text-xs text-amber-700/70 font-medium">Estimated Premium</span>
                              </div>
                              <p className="text-base font-bold text-amber-800">
                                {result.estimated_premium.startsWith('Rs') || result.estimated_premium.startsWith('INR')
                                  ? result.estimated_premium
                                  : `Rs ${result.estimated_premium}`}
                              </p>
                            </div>
                          )}
                          {result.claim_settlement_ratio && (
                            <div className="rounded-xl p-3 bg-emerald-50/80 border border-emerald-200/50">
                              <div className="flex items-center gap-2 mb-1">
                                <RiPercentLine className="w-4 h-4 text-emerald-600" />
                                <span className="text-xs text-emerald-700/70 font-medium">Claim Settlement Ratio</span>
                              </div>
                              <p className="text-base font-bold text-emerald-800 mb-1">
                                {result.claim_settlement_ratio}
                              </p>
                              <Progress value={claimRatioNum} className="h-1.5" />
                            </div>
                          )}
                        </div>

                        {/* Coverage Highlights */}
                        {highlights.length > 0 && (
                          <div className="mb-5">
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Coverage Highlights</h4>
                            <div className="flex flex-wrap gap-1.5">
                              {highlights.map((h, i) => (
                                <Badge key={i} variant="secondary" className="text-xs font-normal py-0.5">
                                  <RiCheckboxCircleLine className="w-3 h-3 mr-1 text-primary" />
                                  {h}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Justification */}
                        {result.justification && (
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Why This Plan</h4>
                            <div className="text-sm text-foreground/80 leading-relaxed">
                              {renderMarkdown(result.justification)}
                            </div>
                          </div>
                        )}
                      </GlassCard>

                      {/* Alternatives */}
                      {alternatives.length > 0 && (
                        <div>
                          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                            <RiFileListLine className="w-4 h-4 text-muted-foreground" />
                            Runner-Up Alternatives
                          </h3>
                          <div className="grid grid-cols-1 gap-3">
                            {alternatives.map((alt, idx) => (
                              <GlassCard key={idx} className="p-4">
                                <div className="flex items-start gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <span className="text-xs font-bold text-secondary-foreground">{idx + 1}</span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    {alt.title && (
                                      <h4 className="text-sm font-semibold text-foreground mb-1">{alt.title}</h4>
                                    )}
                                    <div className="text-sm text-muted-foreground leading-relaxed">
                                      {renderMarkdown(alt.details)}
                                    </div>
                                  </div>
                                </div>
                              </GlassCard>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Follow-up Context (subtle) */}
                      {result.follow_up_context && (
                        <div className="px-3 py-2 rounded-lg bg-secondary/40 border border-border/50">
                          <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <RiInformationLine className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                            <span>{result.follow_up_context}</span>
                          </p>
                        </div>
                      )}

                      <Separator />

                      {/* ======== FOLLOW-UP CHAT ======== */}
                      <GlassCard className="overflow-hidden">
                        <div className="px-5 py-3 border-b border-border/50 flex items-center gap-2">
                          <RiChat3Line className="w-4 h-4 text-primary" />
                          <h3 className="text-sm font-semibold text-foreground">Ask Follow-up Questions</h3>
                        </div>

                        {/* Chat Messages */}
                        <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
                          {chatMessages.length === 0 && (
                            <p className="text-xs text-muted-foreground text-center py-4">
                              Ask anything about the recommended plan, coverage details, claim process, or comparisons.
                            </p>
                          )}
                          {chatMessages.map((msg, idx) => (
                            <div
                              key={idx}
                              className={cn(
                                'flex',
                                msg.role === 'user' ? 'justify-end' : 'justify-start'
                              )}
                            >
                              <div
                                className={cn(
                                  'max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed',
                                  msg.role === 'user'
                                    ? 'bg-primary text-primary-foreground rounded-2xl rounded-tr-md'
                                    : 'rounded-2xl rounded-tl-md border border-border/50'
                                )}
                                style={msg.role === 'agent' ? {
                                  background: 'rgba(255,255,255,0.75)',
                                  backdropFilter: 'blur(8px)',
                                } : undefined}
                              >
                                {msg.role === 'agent'
                                  ? renderMarkdown(msg.content)
                                  : <span>{msg.content}</span>
                                }
                                <p className={cn(
                                  'text-[10px] mt-1.5',
                                  msg.role === 'user' ? 'text-primary-foreground/60 text-right' : 'text-muted-foreground'
                                )}>
                                  {msg.timestamp}
                                </p>
                              </div>
                            </div>
                          ))}
                          {chatLoading && (
                            <div className="flex justify-start">
                              <div className="px-4 py-3 rounded-2xl rounded-tl-md border border-border/50" style={{ background: 'rgba(255,255,255,0.75)' }}>
                                <div className="flex items-center gap-1.5">
                                  <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                  <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                  <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                              </div>
                            </div>
                          )}
                          <div ref={chatEndRef} />
                        </div>

                        {/* Chat Input */}
                        <div className="px-4 py-3 border-t border-border/50 flex items-center gap-2">
                          <Input
                            placeholder="Ask a follow-up question..."
                            className="flex-1 h-9 text-sm bg-white/50"
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault()
                                handleChatSend()
                              }
                            }}
                            disabled={chatLoading}
                          />
                          <Button
                            size="icon"
                            className="h-9 w-9 rounded-xl"
                            onClick={handleChatSend}
                            disabled={chatLoading || !chatInput.trim()}
                          >
                            <RiSendPlaneFill className="w-4 h-4" />
                          </Button>
                        </div>
                      </GlassCard>

                      {/* Start Over */}
                      <div className="flex justify-center">
                        <Button
                          variant="outline"
                          onClick={handleStartOver}
                          className="rounded-xl"
                        >
                          <RiRefreshLine className="w-4 h-4 mr-2" />
                          Start Over
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* ======== AGENT INFO ======== */}
                  <GlassCard className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <RiRobot2Line className="w-4 h-4 text-muted-foreground" />
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">AI Agents</h4>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-secondary/30">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            'w-2 h-2 rounded-full',
                            activeAgentId === MANAGER_AGENT_ID ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'
                          )} />
                          <span className="text-xs font-medium text-foreground">Insurance Advisor Manager</span>
                        </div>
                        <Badge variant="secondary" className="text-[10px] py-0 h-5">Manager</Badge>
                      </div>
                      <div className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-secondary/30">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            'w-2 h-2 rounded-full',
                            activeAgentId === MANAGER_AGENT_ID ? 'bg-primary/50 animate-pulse' : 'bg-muted-foreground/30'
                          )} />
                          <span className="text-xs font-medium text-foreground">Research Sub-Agent</span>
                        </div>
                        <Badge variant="secondary" className="text-[10px] py-0 h-5">Internal</Badge>
                      </div>
                      <div className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-secondary/30">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            'w-2 h-2 rounded-full',
                            activeAgentId === MANAGER_AGENT_ID ? 'bg-primary/50 animate-pulse' : 'bg-muted-foreground/30'
                          )} />
                          <span className="text-xs font-medium text-foreground">Recommendation Sub-Agent</span>
                        </div>
                        <Badge variant="secondary" className="text-[10px] py-0 h-5">Internal</Badge>
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-2">
                      The Manager agent coordinates research and recommendation sub-agents internally.
                    </p>
                  </GlassCard>
                </div>
              </ScrollArea>
            </div>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
