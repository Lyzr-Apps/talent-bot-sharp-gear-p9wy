'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { HiOutlineMagnifyingGlass, HiOutlineUserPlus, HiOutlineMapPin, HiOutlineBuildingOffice } from 'react-icons/hi2'
import { FiLoader } from 'react-icons/fi'

const AGENT_ID = '69a23331bcf11839478254ec'

interface Candidate {
  name: string
  headline: string
  skills: string[]
  experience_years: number
  current_company: string
  location: string
  source_platform: string
  summary: string
  match_relevance: number
}

interface SourcingSectionProps {
  sourcedCandidates: Candidate[]
  setSourcedCandidates: (c: Candidate[]) => void
  selectedForMatching: Candidate[]
  setSelectedForMatching: (c: Candidate[]) => void
  jobDescription: string
  setJobDescription: (d: string) => void
  setActiveSection: (s: string) => void
  setActiveAgentId: (id: string | null) => void
  sampleMode: boolean
}

const sampleCandidates: Candidate[] = [
  { name: 'Sarah Chen', headline: 'Senior Full-Stack Engineer at Google', skills: ['React', 'TypeScript', 'Node.js', 'GraphQL', 'AWS'], experience_years: 7, current_company: 'Google', location: 'San Francisco, CA', source_platform: 'LinkedIn', summary: 'Experienced full-stack engineer with strong background in building scalable web applications. Led multiple frontend architecture redesigns.', match_relevance: 92 },
  { name: 'James Rodriguez', headline: 'Staff Software Engineer at Meta', skills: ['React', 'Python', 'Kubernetes', 'System Design'], experience_years: 9, current_company: 'Meta', location: 'Seattle, WA', source_platform: 'LinkedIn', summary: 'Staff-level engineer with expertise in distributed systems and frontend performance optimization.', match_relevance: 87 },
  { name: 'Emily Nakamura', headline: 'Frontend Lead at Stripe', skills: ['React', 'TypeScript', 'CSS', 'Design Systems', 'Testing'], experience_years: 6, current_company: 'Stripe', location: 'New York, NY', source_platform: 'GitHub', summary: 'Frontend specialist who built Stripe\'s component library. Strong focus on accessibility and developer experience.', match_relevance: 85 },
  { name: 'Michael Torres', headline: 'Senior Developer at Shopify', skills: ['React', 'Ruby on Rails', 'PostgreSQL', 'Docker'], experience_years: 5, current_company: 'Shopify', location: 'Toronto, ON', source_platform: 'Indeed', summary: 'Full-stack developer with e-commerce expertise. Passionate about clean code and test-driven development.', match_relevance: 78 },
  { name: 'Priya Patel', headline: 'Software Engineer II at Microsoft', skills: ['React', 'C#', '.NET', 'Azure', 'TypeScript'], experience_years: 4, current_company: 'Microsoft', location: 'Redmond, WA', source_platform: 'LinkedIn', summary: 'Versatile engineer with cross-platform development experience. Active open source contributor.', match_relevance: 74 },
]

export default function SourcingSection({
  sourcedCandidates,
  setSourcedCandidates,
  selectedForMatching,
  setSelectedForMatching,
  jobDescription,
  setJobDescription,
  setActiveSection,
  setActiveAgentId,
  sampleMode,
}: SourcingSectionProps) {
  const [jobTitle, setJobTitle] = useState('')
  const [skillsInput, setSkillsInput] = useState('')
  const [skills, setSkills] = useState<string[]>([])
  const [experienceLevel, setExperienceLevel] = useState('')
  const [platforms, setPlatforms] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchSummary, setSearchSummary] = useState('')
  const [totalFound, setTotalFound] = useState(0)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const candidates = sampleMode && sourcedCandidates.length === 0 ? sampleCandidates : sourcedCandidates

  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && skillsInput.trim()) {
      e.preventDefault()
      const newSkills = skillsInput.split(',').map(s => s.trim()).filter(s => s && !skills.includes(s))
      setSkills(prev => [...prev, ...newSkills])
      setSkillsInput('')
    }
  }

  const removeSkill = (skill: string) => {
    setSkills(prev => prev.filter(s => s !== skill))
  }

  const togglePlatform = (platform: string) => {
    setPlatforms(prev => prev.includes(platform) ? prev.filter(p => p !== platform) : [...prev, platform])
  }

  const handleSource = async () => {
    if (!jobTitle.trim() && !jobDescription.trim()) {
      setError('Please enter a job title or description.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const message = `Source candidates for the following role:
Job Title: ${jobTitle}
Job Description: ${jobDescription}
Required Skills: ${skills.join(', ')}
Experience Level: ${experienceLevel}
Preferred Platforms: ${platforms.join(', ') || 'Any'}`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (!result.success) {
        setError(result.error ?? 'Failed to source candidates.')
        return
      }
      const data = result.response?.result
      if (!data) {
        setError('No data returned from agent.')
        return
      }
      const cands = Array.isArray(data?.candidates) ? data.candidates : []
      setSourcedCandidates(cands)
      setSearchSummary(data?.search_summary ?? '')
      setTotalFound(data?.total_found ?? cands.length)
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

  const selectAll = () => {
    setSelectedIds(new Set(candidates.map(c => c.name)))
  }

  const deselectAll = () => {
    setSelectedIds(new Set())
  }

  const handleMatchSelected = () => {
    const selected = candidates.filter(c => selectedIds.has(c.name))
    setSelectedForMatching(selected)
    setActiveSection('matching')
  }

  const getRelevanceBadgeColor = (score: number) => {
    if (score >= 80) return 'bg-emerald-100 text-emerald-700 border-emerald-200'
    if (score >= 60) return 'bg-amber-100 text-amber-700 border-amber-200'
    return 'bg-red-100 text-red-700 border-red-200'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Candidate Sourcing</h1>
        <p className="text-sm text-muted-foreground mt-1">Search across job boards and platforms to find qualified candidates</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Panel - Form */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Job Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="jobTitle" className="text-sm font-medium">Job Title</Label>
                <Input id="jobTitle" placeholder="e.g. Senior React Developer" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="jobDesc" className="text-sm font-medium">Job Description</Label>
                <Textarea id="jobDesc" placeholder="Describe the role, responsibilities, and requirements..." value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} className="mt-1 min-h-[120px]" />
              </div>
              <div>
                <Label className="text-sm font-medium">Required Skills</Label>
                <Input placeholder="Type skills, press Enter to add..." value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} onKeyDown={handleAddSkill} className="mt-1" />
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {skills.map(skill => (
                      <Badge key={skill} variant="secondary" className="text-xs cursor-pointer hover:bg-destructive/10" onClick={() => removeSkill(skill)}>
                        {skill} x
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <Label className="text-sm font-medium">Experience Level</Label>
                <Select value={experienceLevel} onValueChange={setExperienceLevel}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select level" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Junior">Junior (0-2 years)</SelectItem>
                    <SelectItem value="Mid">Mid (3-5 years)</SelectItem>
                    <SelectItem value="Senior">Senior (5-8 years)</SelectItem>
                    <SelectItem value="Lead">Lead (8-12 years)</SelectItem>
                    <SelectItem value="Principal">Principal (12+ years)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Preferred Platforms</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {['LinkedIn', 'Indeed', 'Glassdoor', 'GitHub', 'Other'].map(p => (
                    <label key={p} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox checked={platforms.includes(p)} onCheckedChange={() => togglePlatform(p)} />
                      {p}
                    </label>
                  ))}
                </div>
              </div>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</div>
              )}

              <Button onClick={handleSource} disabled={loading} className="w-full">
                {loading ? (
                  <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Sourcing candidates...</>
                ) : (
                  <><HiOutlineMagnifyingGlass className="mr-2 h-4 w-4" /> Start Sourcing</>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel - Results */}
        <div className="lg:col-span-3 space-y-4">
          {searchSummary && (
            <Card className="bg-card border-border">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">{searchSummary}</p>
                  <Badge variant="secondary" className="ml-2">{totalFound} found</Badge>
                </div>
              </CardContent>
            </Card>
          )}

          {candidates.length > 0 ? (
            <>
              <ScrollArea className="h-[calc(100vh-340px)]">
                <div className="space-y-3 pr-3">
                  {candidates.map((c, i) => (
                    <Card key={`${c.name}-${i}`} className={`bg-card border-border transition-all cursor-pointer ${selectedIds.has(c.name) ? 'ring-2 ring-primary/30 border-primary/40' : ''}`} onClick={() => toggleSelect(c.name)}>
                      <CardContent className="py-3 px-4">
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            <Checkbox checked={selectedIds.has(c.name)} onCheckedChange={() => toggleSelect(c.name)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-semibold text-foreground">{c.name}</h3>
                                <p className="text-xs text-muted-foreground">{c.headline}</p>
                              </div>
                              <Badge className={`text-xs shrink-0 ${getRelevanceBadgeColor(c.match_relevance ?? 0)}`}>
                                {c.match_relevance ?? 0}%
                              </Badge>
                            </div>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {Array.isArray(c.skills) && c.skills.map((s, si) => (
                                <Badge key={si} variant="outline" className="text-xs py-0 px-1.5">{s}</Badge>
                              ))}
                            </div>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><HiOutlineBuildingOffice className="h-3 w-3" />{c.current_company}</span>
                              <span className="flex items-center gap-1"><HiOutlineMapPin className="h-3 w-3" />{c.location}</span>
                              <span>{c.experience_years} yrs exp</span>
                              <Badge variant="outline" className="text-xs py-0">{c.source_platform}</Badge>
                            </div>
                            {c.summary && <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{c.summary}</p>}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>

              {/* Batch Actions */}
              <Card className="bg-card border-border">
                <CardContent className="py-3 px-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Button variant="ghost" size="sm" onClick={selectAll} className="text-xs">Select All</Button>
                      <Button variant="ghost" size="sm" onClick={deselectAll} className="text-xs">Deselect All</Button>
                      <span className="text-sm text-muted-foreground">{selectedIds.size} selected</span>
                    </div>
                    <Button size="sm" onClick={handleMatchSelected} disabled={selectedIds.size === 0}>
                      <HiOutlineUserPlus className="mr-1.5 h-3.5 w-3.5" /> Match Selected
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="bg-card border-border">
              <CardContent className="py-16 flex flex-col items-center justify-center text-center">
                <HiOutlineMagnifyingGlass className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">No candidates sourced yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">Enter a job description and click &quot;Start Sourcing&quot; to find qualified candidates across multiple platforms.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
