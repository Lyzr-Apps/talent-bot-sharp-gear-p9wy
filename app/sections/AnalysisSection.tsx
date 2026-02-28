'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { HiOutlineDocumentMagnifyingGlass, HiOutlineCheckCircle, HiOutlineExclamationTriangle, HiOutlineQuestionMarkCircle, HiOutlineLightBulb } from 'react-icons/hi2'
import { FiLoader } from 'react-icons/fi'

const AGENT_ID = '69a23332bcf11839478254ee'

interface DimensionScore {
  score: number
  evidence: string
  assessment: string
}

interface AnalysisResult {
  candidate_name: string
  role: string
  overall_score: number
  overall_recommendation: string
  dimension_scores: {
    technical_skills: DimensionScore
    communication: DimensionScore
    problem_solving: DimensionScore
    leadership_potential: DimensionScore
    culture_fit: DimensionScore
    domain_expertise: DimensionScore
  }
  key_highlights: string[]
  red_flags: string[]
  follow_up_questions: string[]
  interviewer_notes_summary: string
}

interface AnalysisSectionProps {
  analysisResults: AnalysisResult[]
  setAnalysisResults: (r: AnalysisResult[]) => void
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
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{line.replace(/^\d+\.\s/, '')}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

export default function AnalysisSection({
  analysisResults,
  setAnalysisResults,
  setActiveAgentId,
  sampleMode,
}: AnalysisSectionProps) {
  const [candidateName, setCandidateName] = useState('')
  const [role, setRole] = useState('')
  const [interviewNotes, setInterviewNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AnalysisResult | null>(null)

  const handleAnalyze = async () => {
    if (!interviewNotes.trim()) {
      setError('Please paste interview notes or transcript.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const message = `Analyze the following interview notes for candidate: ${candidateName || 'the candidate'}, applying for: ${role || 'the open position'}.

Interview Notes/Transcript:
${interviewNotes}`

    try {
      const res = await callAIAgent(message, AGENT_ID)
      if (!res.success) {
        setError(res.error ?? 'Failed to analyze interview.')
        return
      }
      const data = res.response?.result
      if (!data) {
        setError('No analysis data returned.')
        return
      }

      const dimDefault = { score: 0, evidence: '', assessment: '' }
      const analysisResult: AnalysisResult = {
        candidate_name: data?.candidate_name ?? candidateName,
        role: data?.role ?? role,
        overall_score: data?.overall_score ?? 0,
        overall_recommendation: data?.overall_recommendation ?? '',
        dimension_scores: {
          technical_skills: { ...dimDefault, ...data?.dimension_scores?.technical_skills },
          communication: { ...dimDefault, ...data?.dimension_scores?.communication },
          problem_solving: { ...dimDefault, ...data?.dimension_scores?.problem_solving },
          leadership_potential: { ...dimDefault, ...data?.dimension_scores?.leadership_potential },
          culture_fit: { ...dimDefault, ...data?.dimension_scores?.culture_fit },
          domain_expertise: { ...dimDefault, ...data?.dimension_scores?.domain_expertise },
        },
        key_highlights: Array.isArray(data?.key_highlights) ? data.key_highlights : [],
        red_flags: Array.isArray(data?.red_flags) ? data.red_flags : [],
        follow_up_questions: Array.isArray(data?.follow_up_questions) ? data.follow_up_questions : [],
        interviewer_notes_summary: data?.interviewer_notes_summary ?? '',
      }
      setResult(analysisResult)
      setAnalysisResults([...analysisResults, analysisResult])
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const getRecColor = (rec: string) => {
    const r = rec.toLowerCase()
    if (r.includes('strong_hire') || r.includes('strong hire')) return 'bg-emerald-500 text-white'
    if ((r.includes('hire') || r.includes('yes')) && !r.includes('no') && !r.includes('lean_no')) return 'bg-green-500 text-white'
    if (r.includes('lean_hire') || r.includes('lean hire')) return 'bg-lime-500 text-white'
    if (r.includes('lean_no') || r.includes('lean no')) return 'bg-orange-500 text-white'
    if (r.includes('no_hire') || r.includes('no hire') || r.includes('reject')) return 'bg-red-500 text-white'
    return 'bg-blue-500 text-white'
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600'
    if (score >= 60) return 'text-amber-600'
    return 'text-red-600'
  }

  const dimensionEntries = [
    { key: 'technical_skills', label: 'Technical Skills' },
    { key: 'communication', label: 'Communication' },
    { key: 'problem_solving', label: 'Problem Solving' },
    { key: 'leadership_potential', label: 'Leadership Potential' },
    { key: 'culture_fit', label: 'Culture Fit' },
    { key: 'domain_expertise', label: 'Domain Expertise' },
  ] as const

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Interview Analysis</h1>
        <p className="text-sm text-muted-foreground mt-1">Analyze interview transcripts for structured, evidence-based evaluation</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left - Input */}
        <div className="space-y-4">
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Interview Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Candidate Name</Label>
                  <Input placeholder="Full name" value={candidateName} onChange={(e) => setCandidateName(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Role</Label>
                  <Input placeholder="e.g. Senior Engineer" value={role} onChange={(e) => setRole(e.target.value)} className="mt-1" />
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Interview Notes / Transcript *</Label>
                <Textarea placeholder="Paste the interview notes or transcript here..." value={interviewNotes} onChange={(e) => setInterviewNotes(e.target.value)} className="mt-1 min-h-[300px] font-mono text-xs" />
              </div>
              {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}
              <Button onClick={handleAnalyze} disabled={loading} className="w-full">
                {loading ? (
                  <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Analyzing interview...</>
                ) : (
                  <><HiOutlineDocumentMagnifyingGlass className="mr-2 h-4 w-4" /> Analyze Interview</>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right - Results */}
        <div className="space-y-4">
          {result ? (
            <ScrollArea className="h-[calc(100vh-240px)]">
              <div className="space-y-4 pr-3">
                {/* Overall Score & Recommendation */}
                <Card className="bg-card border-border">
                  <CardContent className="py-5 px-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Overall Assessment</p>
                        <p className="text-sm font-medium mt-0.5">{result.candidate_name} - {result.role}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-3xl font-bold ${getScoreColor(result.overall_score)}`}>{result.overall_score}</p>
                        <p className="text-xs text-muted-foreground">/100</p>
                      </div>
                    </div>
                    {result.overall_recommendation && (
                      <Badge className={`mt-3 ${getRecColor(result.overall_recommendation)}`}>
                        {result.overall_recommendation}
                      </Badge>
                    )}
                  </CardContent>
                </Card>

                {/* Dimension Scores */}
                <Card className="bg-card border-border">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Competency Scores</CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4 space-y-4">
                    {dimensionEntries.map(d => {
                      const dim = result.dimension_scores?.[d.key]
                      const score = dim?.score ?? 0
                      return (
                        <div key={d.key}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium text-foreground">{d.label}</span>
                            <span className={`text-sm font-bold ${getScoreColor(score)}`}>{score}/100</span>
                          </div>
                          <Progress value={score} className="h-2 mb-1" />
                          {dim?.assessment && (
                            <p className="text-xs text-muted-foreground mt-1">{dim.assessment}</p>
                          )}
                          {dim?.evidence && (
                            <p className="text-xs text-muted-foreground/70 mt-0.5 italic">&quot;{dim.evidence}&quot;</p>
                          )}
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>

                {/* Key Highlights */}
                {result.key_highlights.length > 0 && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                        <HiOutlineLightBulb className="h-4 w-4 text-emerald-500" /> Key Highlights
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4">
                      <ul className="space-y-1.5">
                        {result.key_highlights.map((h, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <HiOutlineCheckCircle className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />{h}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {/* Red Flags */}
                {result.red_flags.length > 0 && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                        <HiOutlineExclamationTriangle className="h-4 w-4 text-red-500" /> Red Flags
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4">
                      <ul className="space-y-1.5">
                        {result.red_flags.map((f, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <HiOutlineExclamationTriangle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />{f}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {/* Follow-up Questions */}
                {result.follow_up_questions.length > 0 && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                        <HiOutlineQuestionMarkCircle className="h-4 w-4 text-blue-500" /> Follow-up Questions
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4">
                      <ol className="space-y-1.5">
                        {result.follow_up_questions.map((q, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="text-xs font-bold text-blue-500 mt-0.5 shrink-0">{i + 1}.</span>{q}
                          </li>
                        ))}
                      </ol>
                    </CardContent>
                  </Card>
                )}

                {/* Interviewer Notes Summary */}
                {result.interviewer_notes_summary && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Notes Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4">
                      {renderMarkdown(result.interviewer_notes_summary)}
                    </CardContent>
                  </Card>
                )}
              </div>
            </ScrollArea>
          ) : (
            <Card className="bg-card border-border">
              <CardContent className="py-16 flex flex-col items-center justify-center text-center">
                <HiOutlineDocumentMagnifyingGlass className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">No analysis results yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">Paste interview notes or a transcript, then click &quot;Analyze Interview&quot; to get a structured evaluation report.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
