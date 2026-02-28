'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { HiOutlineChevronDown, HiOutlineChevronUp, HiOutlineScale, HiOutlineArrowRight } from 'react-icons/hi2'
import { FiLoader } from 'react-icons/fi'

const AGENT_ID = '69a233316688d7fdfe2a0010'

interface RankedCandidate {
  name: string
  match_score: number
  skill_matches: string[]
  skill_gaps: string[]
  strengths: string[]
  concerns: string[]
  reasoning: string
}

interface MatchingSectionProps {
  selectedForMatching: any[]
  rankedCandidates: RankedCandidate[]
  setRankedCandidates: (c: RankedCandidate[]) => void
  selectedForScreening: any[]
  setSelectedForScreening: (c: any[]) => void
  jobDescription: string
  setActiveSection: (s: string) => void
  setActiveAgentId: (id: string | null) => void
  sampleMode: boolean
}

const sampleRanked: RankedCandidate[] = [
  { name: 'Sarah Chen', match_score: 94, skill_matches: ['React', 'TypeScript', 'Node.js', 'AWS'], skill_gaps: ['GraphQL depth'], strengths: ['Strong architecture experience', 'Led frontend redesigns at Google', 'Excellent problem solving'], concerns: ['May require higher compensation'], reasoning: 'Sarah is an outstanding match with 7 years of experience directly aligned to the role requirements. Her Google tenure and architecture skills make her a top candidate.' },
  { name: 'James Rodriguez', match_score: 88, skill_matches: ['React', 'System Design', 'Python'], skill_gaps: ['TypeScript depth', 'Node.js'], strengths: ['Staff-level experience', 'Distributed systems expertise', 'Performance optimization'], concerns: ['May be overqualified for the role', 'Salary expectations'], reasoning: 'James brings exceptional seniority and system design skills, though some required skills are secondary for him.' },
  { name: 'Emily Nakamura', match_score: 83, skill_matches: ['React', 'TypeScript', 'Design Systems', 'Testing'], skill_gaps: ['Backend experience', 'Cloud infrastructure'], strengths: ['Component library expertise', 'Accessibility focus', 'Developer experience'], concerns: ['Limited backend experience'], reasoning: 'Emily excels in frontend specialization with design system expertise, making her strong for UI-focused aspects of the role.' },
]

export default function MatchingSection({
  selectedForMatching,
  rankedCandidates,
  setRankedCandidates,
  selectedForScreening,
  setSelectedForScreening,
  jobDescription,
  setActiveSection,
  setActiveAgentId,
  sampleMode,
}: MatchingSectionProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [jobSummary, setJobSummary] = useState('')
  const [totalEvaluated, setTotalEvaluated] = useState(0)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const ranked = sampleMode && rankedCandidates.length === 0 ? sampleRanked : rankedCandidates

  const handleMatch = async () => {
    if (selectedForMatching.length === 0 && !sampleMode) {
      setError('No candidates selected for matching. Go back to Sourcing to select candidates.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const candidateProfiles = (sampleMode ? selectedForMatching : selectedForMatching).map(c =>
      `- ${c.name}: ${c.headline ?? ''}, Skills: ${Array.isArray(c.skills) ? c.skills.join(', ') : ''}, Experience: ${c.experience_years ?? 0} years, Company: ${c.current_company ?? ''}`
    ).join('\n')

    const message = `Match and rank the following candidates against this job:

Job Description: ${jobDescription || 'Senior React Developer with 5+ years experience in building scalable web applications'}

Candidates:
${candidateProfiles || 'Use the candidates provided in context'}`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (!result.success) {
        setError(result.error ?? 'Failed to match candidates.')
        return
      }
      const data = result.response?.result
      if (!data) {
        setError('No data returned from agent.')
        return
      }
      const rc = Array.isArray(data?.ranked_candidates) ? data.ranked_candidates : []
      setRankedCandidates(rc)
      setJobSummary(data?.job_summary ?? '')
      setTotalEvaluated(data?.total_evaluated ?? rc.length)
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const toggleSelect = (name: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  const handleScreenSelected = () => {
    const selected = ranked.filter(c => selectedIds.has(c.name))
    setSelectedForScreening(selected)
    setActiveSection('evaluation')
  }

  const getScoreBadge = (score: number) => {
    if (score >= 80) return 'bg-emerald-100 text-emerald-700'
    if (score >= 60) return 'bg-amber-100 text-amber-700'
    return 'bg-red-100 text-red-700'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Candidate Matching</h1>
        <p className="text-sm text-muted-foreground mt-1">Rank and match candidates against job requirements</p>
      </div>

      {/* Selected Candidates Summary */}
      <Card className="bg-card border-border">
        <CardContent className="py-4 px-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">
                {selectedForMatching.length > 0
                  ? `${selectedForMatching.length} candidates selected for matching`
                  : sampleMode ? '3 sample candidates ready for matching' : 'No candidates selected'}
              </p>
              {selectedForMatching.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {selectedForMatching.map((c, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">{c.name}</Badge>
                  ))}
                </div>
              )}
            </div>
            <Button onClick={handleMatch} disabled={loading}>
              {loading ? (
                <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Matching...</>
              ) : (
                <><HiOutlineScale className="mr-2 h-4 w-4" /> Match & Rank</>
              )}
            </Button>
          </div>
          {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
        </CardContent>
      </Card>

      {jobSummary && (
        <Card className="bg-card border-border">
          <CardContent className="py-3 px-5">
            <p className="text-sm text-muted-foreground">{jobSummary}</p>
            <Badge variant="secondary" className="text-xs mt-1">{totalEvaluated} evaluated</Badge>
          </CardContent>
        </Card>
      )}

      {/* Ranked Results */}
      {ranked.length > 0 ? (
        <>
          <Card className="bg-card border-border">
            <CardContent className="p-0">
              <ScrollArea className="h-[calc(100vh-420px)]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10"></TableHead>
                      <TableHead className="text-xs w-10">Rank</TableHead>
                      <TableHead className="text-xs">Candidate</TableHead>
                      <TableHead className="text-xs text-center">Score</TableHead>
                      <TableHead className="text-xs">Key Matches</TableHead>
                      <TableHead className="text-xs">Skill Gaps</TableHead>
                      <TableHead className="text-xs w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ranked.map((c, i) => (
                      <React.Fragment key={`${c.name}-${i}`}>
                        <TableRow className="cursor-pointer hover:bg-muted/50" onClick={() => setExpandedRow(expandedRow === c.name ? null : c.name)}>
                          <TableCell className="py-2.5">
                            <Checkbox checked={selectedIds.has(c.name)} onCheckedChange={() => toggleSelect(c.name)} onClick={(e) => e.stopPropagation()} />
                          </TableCell>
                          <TableCell className="py-2.5">
                            <span className="text-sm font-bold text-foreground">#{i + 1}</span>
                          </TableCell>
                          <TableCell className="py-2.5">
                            <span className="text-sm font-medium">{c.name}</span>
                          </TableCell>
                          <TableCell className="py-2.5 text-center">
                            <Badge className={`text-xs ${getScoreBadge(c.match_score ?? 0)}`}>
                              {c.match_score ?? 0}%
                            </Badge>
                          </TableCell>
                          <TableCell className="py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {Array.isArray(c.skill_matches) && c.skill_matches.slice(0, 3).map((s, si) => (
                                <Badge key={si} variant="outline" className="text-xs py-0 px-1.5 text-emerald-600 border-emerald-200">{s}</Badge>
                              ))}
                              {Array.isArray(c.skill_matches) && c.skill_matches.length > 3 && (
                                <span className="text-xs text-muted-foreground">+{c.skill_matches.length - 3}</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {Array.isArray(c.skill_gaps) && c.skill_gaps.slice(0, 2).map((s, si) => (
                                <Badge key={si} variant="outline" className="text-xs py-0 px-1.5 text-amber-600 border-amber-200">{s}</Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="py-2.5">
                            {expandedRow === c.name ? <HiOutlineChevronUp className="h-4 w-4 text-muted-foreground" /> : <HiOutlineChevronDown className="h-4 w-4 text-muted-foreground" />}
                          </TableCell>
                        </TableRow>
                        {expandedRow === c.name && (
                          <TableRow>
                            <TableCell colSpan={7} className="bg-muted/30 px-6 py-4">
                              <div className="space-y-3">
                                <div>
                                  <p className="text-xs font-semibold text-foreground mb-1">Reasoning</p>
                                  <p className="text-sm text-muted-foreground">{c.reasoning}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-xs font-semibold text-emerald-600 mb-1">Strengths</p>
                                    <ul className="space-y-0.5">
                                      {Array.isArray(c.strengths) && c.strengths.map((s, si) => (
                                        <li key={si} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                          <span className="text-emerald-500 mt-0.5">+</span>{s}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold text-amber-600 mb-1">Concerns</p>
                                    <ul className="space-y-0.5">
                                      {Array.isArray(c.concerns) && c.concerns.map((s, si) => (
                                        <li key={si} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                          <span className="text-amber-500 mt-0.5">-</span>{s}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardContent className="py-3 px-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{selectedIds.size} selected for screening</span>
                <Button size="sm" onClick={handleScreenSelected} disabled={selectedIds.size === 0}>
                  <HiOutlineArrowRight className="mr-1.5 h-3.5 w-3.5" /> Start Screening
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card className="bg-card border-border">
          <CardContent className="py-16 flex flex-col items-center justify-center text-center">
            <HiOutlineScale className="h-10 w-10 text-muted-foreground/40 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">No matching results yet</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">Select candidates from the Sourcing stage, then click &quot;Match & Rank&quot; to evaluate their fit.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
