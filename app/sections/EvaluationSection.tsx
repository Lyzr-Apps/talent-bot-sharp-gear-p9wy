'use client'

import React, { useState, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { HiOutlineChatBubbleLeftRight, HiOutlineCheckCircle, HiOutlineExclamationTriangle } from 'react-icons/hi2'
import { FiLoader, FiSend } from 'react-icons/fi'

const AGENT_ID = '69a233317e35e3f1981aa5f8'

interface ChatMessage {
  role: 'agent' | 'user'
  content: string
}

interface DimensionScores {
  technical: number
  behavioral: number
  problem_solving: number
  communication: number
  culture_fit: number
}

interface EvalResult {
  candidate_name: string
  role: string
  overall_score: number
  dimension_scores: DimensionScores
  questions: { question: string; category: string }[]
  key_strengths: string[]
  concerns: string[]
  recommendation: string
  detailed_assessment: string
  screening_complete: boolean
}

interface EvaluationSectionProps {
  selectedForScreening: any[]
  evaluationResults: any[]
  setEvaluationResults: (r: any[]) => void
  setActiveAgentId: (id: string | null) => void
  sampleMode: boolean
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

export default function EvaluationSection({
  selectedForScreening,
  evaluationResults,
  setEvaluationResults,
  setActiveAgentId,
  sampleMode,
}: EvaluationSectionProps) {
  const [candidateName, setCandidateName] = useState('')
  const [candidateRole, setCandidateRole] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [evalResult, setEvalResult] = useState<EvalResult | null>(null)
  const [screeningStarted, setScreeningStarted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const startScreening = async () => {
    if (!candidateName.trim()) {
      setError('Please enter a candidate name.')
      return
    }
    setScreeningStarted(true)
    setError(null)
    setLoading(true)
    setActiveAgentId(AGENT_ID)

    const candidateInfo = selectedForScreening.find(c => c.name === candidateName)
    const skills = Array.isArray(candidateInfo?.skill_matches) ? candidateInfo.skill_matches.join(', ')
      : Array.isArray(candidateInfo?.skills) ? candidateInfo.skills.join(', ') : ''

    const message = `Start a screening evaluation for candidate: ${candidateName}, applying for the role: ${candidateRole || 'Software Engineer'}. ${skills ? `Their key skills include: ${skills}.` : ''} Please begin the screening by asking the first question.`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (!result.success) {
        setError(result.error ?? 'Failed to start screening.')
        setScreeningStarted(false)
        return
      }
      const data = result.response?.result
      if (data?.screening_complete) {
        handleCompletedScreening(data)
        return
      }
      const questions = Array.isArray(data?.questions) ? data.questions : []
      if (questions.length > 0) {
        setMessages([{ role: 'agent', content: questions[0]?.question ?? 'Let us begin the screening.' }])
      } else {
        const text = data?.detailed_assessment ?? result.response?.message ?? 'Let us begin the screening. Can you tell me about your experience?'
        setMessages([{ role: 'agent', content: text }])
      }
    } catch {
      setError('An unexpected error occurred.')
      setScreeningStarted(false)
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const sendMessage = async () => {
    if (!chatInput.trim() || loading) return
    const userMsg = chatInput.trim()
    setChatInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setLoading(true)
    setActiveAgentId(AGENT_ID)
    setError(null)

    try {
      const result = await callAIAgent(userMsg, AGENT_ID)
      if (!result.success) {
        setMessages(prev => [...prev, { role: 'agent', content: 'I encountered an issue. Please try again.' }])
        return
      }
      const data = result.response?.result
      if (data?.screening_complete) {
        handleCompletedScreening(data)
        return
      }
      const questions = Array.isArray(data?.questions) ? data.questions : []
      if (questions.length > 0) {
        const lastQ = questions[questions.length - 1]
        setMessages(prev => [...prev, { role: 'agent', content: lastQ?.question ?? 'Next question coming up.' }])
      } else {
        const text = data?.detailed_assessment ?? result.response?.message ?? 'Thank you. Let me continue the evaluation.'
        setMessages(prev => [...prev, { role: 'agent', content: text }])
      }

      if (data?.dimension_scores) {
        setEvalResult(prev => ({
          ...(prev ?? {} as EvalResult),
          dimension_scores: data.dimension_scores,
          overall_score: data.overall_score ?? prev?.overall_score ?? 0,
          candidate_name: data.candidate_name ?? candidateName,
          role: data.role ?? candidateRole,
          key_strengths: Array.isArray(data.key_strengths) ? data.key_strengths : prev?.key_strengths ?? [],
          concerns: Array.isArray(data.concerns) ? data.concerns : prev?.concerns ?? [],
          recommendation: data.recommendation ?? prev?.recommendation ?? '',
          detailed_assessment: data.detailed_assessment ?? prev?.detailed_assessment ?? '',
          screening_complete: false,
          questions: Array.isArray(data.questions) ? data.questions : prev?.questions ?? [],
        }))
      }
    } catch {
      setMessages(prev => [...prev, { role: 'agent', content: 'An error occurred. Please try again.' }])
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const completeScreening = async () => {
    setLoading(true)
    setActiveAgentId(AGENT_ID)
    setError(null)

    try {
      const result = await callAIAgent(`Please complete the screening evaluation for ${candidateName} and provide a final comprehensive assessment with scores.`, AGENT_ID)
      if (!result.success) {
        setError(result.error ?? 'Failed to complete screening.')
        return
      }
      const data = result.response?.result
      if (data) {
        handleCompletedScreening(data)
      }
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleCompletedScreening = (data: any) => {
    const finalResult: EvalResult = {
      candidate_name: data?.candidate_name ?? candidateName,
      role: data?.role ?? candidateRole,
      overall_score: data?.overall_score ?? 0,
      dimension_scores: {
        technical: data?.dimension_scores?.technical ?? 0,
        behavioral: data?.dimension_scores?.behavioral ?? 0,
        problem_solving: data?.dimension_scores?.problem_solving ?? 0,
        communication: data?.dimension_scores?.communication ?? 0,
        culture_fit: data?.dimension_scores?.culture_fit ?? 0,
      },
      questions: Array.isArray(data?.questions) ? data.questions : [],
      key_strengths: Array.isArray(data?.key_strengths) ? data.key_strengths : [],
      concerns: Array.isArray(data?.concerns) ? data.concerns : [],
      recommendation: data?.recommendation ?? '',
      detailed_assessment: data?.detailed_assessment ?? '',
      screening_complete: true,
    }
    setEvalResult(finalResult)
    setEvaluationResults([...evaluationResults, finalResult])
    setMessages(prev => [...prev, { role: 'agent', content: 'Screening evaluation is now complete. Please review the assessment report.' }])
  }

  const getRecBadgeColor = (rec: string) => {
    const r = rec.toLowerCase()
    if (r.includes('strong') && r.includes('hire')) return 'bg-emerald-100 text-emerald-700'
    if (r.includes('hire') && !r.includes('no')) return 'bg-green-100 text-green-700'
    if (r.includes('lean') && r.includes('hire')) return 'bg-amber-100 text-amber-700'
    if (r.includes('no')) return 'bg-red-100 text-red-700'
    return 'bg-blue-100 text-blue-700'
  }

  const dimensions = [
    { key: 'technical', label: 'Technical' },
    { key: 'behavioral', label: 'Behavioral' },
    { key: 'problem_solving', label: 'Problem Solving' },
    { key: 'communication', label: 'Communication' },
    { key: 'culture_fit', label: 'Culture Fit' },
  ] as const

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Candidate Evaluation</h1>
        <p className="text-sm text-muted-foreground mt-1">Interactive AI-driven screening assessment</p>
      </div>

      {!screeningStarted ? (
        <Card className="bg-card border-border max-w-lg">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Start Screening</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Candidate Name</label>
              {selectedForScreening.length > 0 ? (
                <select className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={candidateName} onChange={(e) => setCandidateName(e.target.value)}>
                  <option value="">Select candidate...</option>
                  {selectedForScreening.map((c, i) => (
                    <option key={i} value={c.name}>{c.name}</option>
                  ))}
                </select>
              ) : (
                <Input placeholder="Enter candidate name" value={candidateName} onChange={(e) => setCandidateName(e.target.value)} className="mt-1" />
              )}
            </div>
            <div>
              <label className="text-sm font-medium">Role</label>
              <Input placeholder="e.g. Senior React Developer" value={candidateRole} onChange={(e) => setCandidateRole(e.target.value)} className="mt-1" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button onClick={startScreening} disabled={loading} className="w-full">
              {loading ? <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Starting...</> : <><HiOutlineChatBubbleLeftRight className="mr-2 h-4 w-4" /> Begin Screening</>}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left - Candidate Info */}
          <div className="space-y-4">
            <Card className="bg-card border-border">
              <CardContent className="py-4 px-5">
                <h3 className="text-sm font-semibold text-foreground">{candidateName || 'Candidate'}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{candidateRole || 'Software Engineer'}</p>
                {evalResult?.overall_score ? (
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">Overall Score</span>
                      <span className="text-lg font-bold text-foreground">{evalResult.overall_score}/100</span>
                    </div>
                    <Progress value={evalResult.overall_score} className="h-2" />
                  </div>
                ) : null}
                {evalResult?.recommendation && (
                  <Badge className={`mt-2 text-xs ${getRecBadgeColor(evalResult.recommendation)}`}>{evalResult.recommendation}</Badge>
                )}
              </CardContent>
            </Card>
            {messages.length >= 2 && !evalResult?.screening_complete && (
              <Button onClick={completeScreening} variant="outline" disabled={loading} className="w-full">
                {loading ? <FiLoader className="mr-2 h-4 w-4 animate-spin" /> : <HiOutlineCheckCircle className="mr-2 h-4 w-4" />}
                Complete Screening
              </Button>
            )}
          </div>

          {/* Center - Chat */}
          <div className="lg:col-span-1">
            <Card className="bg-card border-border h-[calc(100vh-280px)] flex flex-col">
              <CardHeader className="pb-2 pt-3 px-4">
                <CardTitle className="text-sm font-semibold">Screening Chat</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
                <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-muted rounded-lg px-3 py-2">
                        <FiLoader className="h-4 w-4 animate-spin text-muted-foreground" />
                      </div>
                    </div>
                  )}
                </div>
                <div className="border-t border-border p-3 flex gap-2">
                  <Input placeholder="Type candidate's response..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMessage()} disabled={loading || !!evalResult?.screening_complete} className="flex-1" />
                  <Button size="icon" onClick={sendMessage} disabled={loading || !chatInput.trim() || !!evalResult?.screening_complete}>
                    <FiSend className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right - Scoring */}
          <div className="space-y-4">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2 pt-3 px-4">
                <CardTitle className="text-sm font-semibold">Dimension Scores</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-3">
                {dimensions.map(d => {
                  const score = evalResult?.dimension_scores?.[d.key] ?? 0
                  return (
                    <div key={d.key}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-muted-foreground">{d.label}</span>
                        <span className="text-xs font-semibold text-foreground">{score}/100</span>
                      </div>
                      <Progress value={score} className="h-1.5" />
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            {evalResult?.screening_complete && (
              <>
                {(evalResult?.key_strengths?.length ?? 0) > 0 && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-3 px-4">
                      <CardTitle className="text-sm font-semibold text-emerald-600">Key Strengths</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-3">
                      <ul className="space-y-1">
                        {Array.isArray(evalResult.key_strengths) && evalResult.key_strengths.map((s, i) => (
                          <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <HiOutlineCheckCircle className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />{s}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
                {(evalResult?.concerns?.length ?? 0) > 0 && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-3 px-4">
                      <CardTitle className="text-sm font-semibold text-amber-600">Concerns</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-3">
                      <ul className="space-y-1">
                        {Array.isArray(evalResult.concerns) && evalResult.concerns.map((s, i) => (
                          <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <HiOutlineExclamationTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />{s}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
                {evalResult?.detailed_assessment && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-3 px-4">
                      <CardTitle className="text-sm font-semibold">Detailed Assessment</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-3">
                      {renderMarkdown(evalResult.detailed_assessment)}
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
