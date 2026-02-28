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
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { HiOutlineBanknotes, HiOutlineChartBar, HiOutlineShieldCheck, HiOutlineExclamationTriangle, HiOutlineCheckCircle } from 'react-icons/hi2'
import { FiLoader } from 'react-icons/fi'

const AGENT_ID = '69a23333bf1c1e2382dd5f5c'

interface NegotiationResult {
  role: string
  location: string
  market_analysis: {
    median: number
    p25: number
    p75: number
    top_of_market: number
  }
  recommended_offer: {
    base_salary: number
    bonus: number
    equity: string
    total_compensation: number
    benefits: string[]
  }
  negotiation_talking_points: string[]
  risk_assessment: {
    acceptance_likelihood: string
    risk_factors: string[]
  }
  budget_analysis: {
    within_budget: boolean
    budget_utilization_percent: number
  }
  final_recommendation: string
}

interface NegotiationSectionProps {
  negotiationResults: NegotiationResult | null
  setNegotiationResults: (r: NegotiationResult | null) => void
  setActiveAgentId: (id: string | null) => void
  sampleMode: boolean
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

function formatCurrency(value: number) {
  if (!value && value !== 0) return '$0'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
}

export default function NegotiationSection({
  negotiationResults,
  setNegotiationResults,
  setActiveAgentId,
  sampleMode,
}: NegotiationSectionProps) {
  const [formData, setFormData] = useState({
    roleTitle: '',
    location: '',
    experienceLevel: 'Senior',
    budgetMin: '',
    budgetMax: '',
    candidateExpectations: '',
    equityDetails: '',
  })
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const benefitsOptions = ['Health Insurance', '401k Match', 'Stock Options', 'Remote Work', 'Unlimited PTO', 'Signing Bonus', 'Relocation Assistance', 'Learning Budget']

  const toggleBenefit = (b: string) => {
    setSelectedBenefits(prev => prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b])
  }

  const handleNegotiate = async () => {
    if (!formData.roleTitle.trim()) {
      setError('Please enter a role title.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const message = `Analyze compensation and provide a negotiation strategy for:
Role: ${formData.roleTitle}
Location: ${formData.location || 'Remote / US'}
Experience Level: ${formData.experienceLevel}
Budget Range: ${formData.budgetMin ? `$${formData.budgetMin}` : 'Not specified'} - ${formData.budgetMax ? `$${formData.budgetMax}` : 'Not specified'}
${formData.candidateExpectations ? `Candidate Salary Expectations: $${formData.candidateExpectations}` : ''}
Benefits to Include: ${selectedBenefits.join(', ') || 'Standard package'}
${formData.equityDetails ? `Equity/Bonus Details: ${formData.equityDetails}` : ''}`

    try {
      const res = await callAIAgent(message, AGENT_ID)
      if (!res.success) {
        setError(res.error ?? 'Failed to analyze compensation.')
        return
      }
      const data = res.response?.result
      if (!data) {
        setError('No data returned.')
        return
      }
      const negResult: NegotiationResult = {
        role: data?.role ?? formData.roleTitle,
        location: data?.location ?? formData.location,
        market_analysis: {
          median: data?.market_analysis?.median ?? 0,
          p25: data?.market_analysis?.p25 ?? 0,
          p75: data?.market_analysis?.p75 ?? 0,
          top_of_market: data?.market_analysis?.top_of_market ?? 0,
        },
        recommended_offer: {
          base_salary: data?.recommended_offer?.base_salary ?? 0,
          bonus: data?.recommended_offer?.bonus ?? 0,
          equity: data?.recommended_offer?.equity ?? '',
          total_compensation: data?.recommended_offer?.total_compensation ?? 0,
          benefits: Array.isArray(data?.recommended_offer?.benefits) ? data.recommended_offer.benefits : [],
        },
        negotiation_talking_points: Array.isArray(data?.negotiation_talking_points) ? data.negotiation_talking_points : [],
        risk_assessment: {
          acceptance_likelihood: data?.risk_assessment?.acceptance_likelihood ?? '',
          risk_factors: Array.isArray(data?.risk_assessment?.risk_factors) ? data.risk_assessment.risk_factors : [],
        },
        budget_analysis: {
          within_budget: data?.budget_analysis?.within_budget ?? false,
          budget_utilization_percent: data?.budget_analysis?.budget_utilization_percent ?? 0,
        },
        final_recommendation: data?.final_recommendation ?? '',
      }
      setNegotiationResults(negResult)
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const result = negotiationResults

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Compensation Negotiation</h1>
        <p className="text-sm text-muted-foreground mt-1">Market analysis and negotiation strategy for competitive offers</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Compensation Parameters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Role Title *</Label>
                <Input placeholder="e.g. Senior Engineer" value={formData.roleTitle} onChange={(e) => setFormData(prev => ({ ...prev, roleTitle: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Location</Label>
                <Input placeholder="e.g. San Francisco, CA" value={formData.location} onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Experience Level</Label>
              <Select value={formData.experienceLevel} onValueChange={(v) => setFormData(prev => ({ ...prev, experienceLevel: v }))}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Junior">Junior</SelectItem>
                  <SelectItem value="Mid">Mid-Level</SelectItem>
                  <SelectItem value="Senior">Senior</SelectItem>
                  <SelectItem value="Staff">Staff</SelectItem>
                  <SelectItem value="Principal">Principal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Budget Min ($)</Label>
                <Input type="number" placeholder="120000" value={formData.budgetMin} onChange={(e) => setFormData(prev => ({ ...prev, budgetMin: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Budget Max ($)</Label>
                <Input type="number" placeholder="180000" value={formData.budgetMax} onChange={(e) => setFormData(prev => ({ ...prev, budgetMax: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Candidate Expectations ($)</Label>
              <Input type="number" placeholder="160000 (optional)" value={formData.candidateExpectations} onChange={(e) => setFormData(prev => ({ ...prev, candidateExpectations: e.target.value }))} className="mt-1" />
            </div>

            <div>
              <Label className="text-sm font-medium">Benefits Package</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {benefitsOptions.map(b => (
                  <label key={b} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox checked={selectedBenefits.includes(b)} onCheckedChange={() => toggleBenefit(b)} />
                    {b}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Equity / Signing Bonus Details</Label>
              <Textarea placeholder="Optional: equity vesting schedule, signing bonus amount..." value={formData.equityDetails} onChange={(e) => setFormData(prev => ({ ...prev, equityDetails: e.target.value }))} className="mt-1" />
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}

            <Button onClick={handleNegotiate} disabled={loading} className="w-full">
              {loading ? (
                <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Analyzing compensation...</>
              ) : (
                <><HiOutlineBanknotes className="mr-2 h-4 w-4" /> Analyze & Recommend</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-4">
          {result ? (
            <ScrollArea className="h-[calc(100vh-240px)]">
              <div className="space-y-4 pr-3">
                {/* Market Analysis */}
                <Card className="bg-card border-border">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                      <HiOutlineChartBar className="h-4 w-4 text-blue-500" /> Market Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4">
                    <div className="space-y-3">
                      <div className="relative h-8 bg-muted rounded-full overflow-hidden">
                        <div className="absolute inset-y-0 left-0 bg-blue-100 rounded-full" style={{ width: '100%' }} />
                        <div className="absolute inset-y-0 bg-blue-300 rounded-full" style={{ left: `${Math.min(((result.market_analysis.p25) / (result.market_analysis.top_of_market || 1)) * 100, 100)}%`, width: `${Math.min(((result.market_analysis.p75 - result.market_analysis.p25) / (result.market_analysis.top_of_market || 1)) * 100, 50)}%` }} />
                        <div className="absolute inset-y-0 w-0.5 bg-blue-600" style={{ left: `${Math.min(((result.market_analysis.median) / (result.market_analysis.top_of_market || 1)) * 100, 100)}%` }} />
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div>
                          <p className="text-xs text-muted-foreground">P25</p>
                          <p className="text-sm font-semibold">{formatCurrency(result.market_analysis.p25)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Median</p>
                          <p className="text-sm font-semibold text-blue-600">{formatCurrency(result.market_analysis.median)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">P75</p>
                          <p className="text-sm font-semibold">{formatCurrency(result.market_analysis.p75)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Top</p>
                          <p className="text-sm font-semibold">{formatCurrency(result.market_analysis.top_of_market)}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Recommended Offer */}
                <Card className="bg-card border-border">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                      <HiOutlineBanknotes className="h-4 w-4 text-emerald-500" /> Recommended Offer
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg bg-muted/40">
                        <p className="text-xs text-muted-foreground">Base Salary</p>
                        <p className="text-lg font-bold text-foreground">{formatCurrency(result.recommended_offer.base_salary)}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/40">
                        <p className="text-xs text-muted-foreground">Bonus</p>
                        <p className="text-lg font-bold text-foreground">{formatCurrency(result.recommended_offer.bonus)}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/40">
                        <p className="text-xs text-muted-foreground">Equity</p>
                        <p className="text-sm font-semibold text-foreground">{result.recommended_offer.equity || 'N/A'}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-emerald-50">
                        <p className="text-xs text-muted-foreground">Total Compensation</p>
                        <p className="text-lg font-bold text-emerald-700">{formatCurrency(result.recommended_offer.total_compensation)}</p>
                      </div>
                    </div>
                    {Array.isArray(result.recommended_offer.benefits) && result.recommended_offer.benefits.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs text-muted-foreground mb-1.5">Benefits</p>
                        <div className="flex flex-wrap gap-1">
                          {result.recommended_offer.benefits.map((b, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{b}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Budget Analysis */}
                <Card className="bg-card border-border">
                  <CardContent className="py-4 px-5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Budget Utilization</span>
                      <Badge className={result.budget_analysis.within_budget ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>
                        {result.budget_analysis.within_budget ? 'Within Budget' : 'Over Budget'}
                      </Badge>
                    </div>
                    <Progress value={Math.min(result.budget_analysis.budget_utilization_percent, 100)} className="h-2" />
                    <p className="text-xs text-muted-foreground mt-1">{result.budget_analysis.budget_utilization_percent}% of budget utilized</p>
                  </CardContent>
                </Card>

                {/* Negotiation Talking Points */}
                {result.negotiation_talking_points.length > 0 && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Negotiation Talking Points</CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4">
                      <ol className="space-y-2">
                        {result.negotiation_talking_points.map((tp, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="text-xs font-bold text-primary mt-0.5 shrink-0 bg-primary/10 rounded-full w-5 h-5 flex items-center justify-center">{i + 1}</span>
                            {tp}
                          </li>
                        ))}
                      </ol>
                    </CardContent>
                  </Card>
                )}

                {/* Risk Assessment */}
                <Card className="bg-card border-border">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                      <HiOutlineShieldCheck className="h-4 w-4 text-amber-500" /> Risk Assessment
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4">
                    <div className="mb-2">
                      <p className="text-xs text-muted-foreground">Acceptance Likelihood</p>
                      <p className="text-sm font-semibold text-foreground">{result.risk_assessment.acceptance_likelihood || 'N/A'}</p>
                    </div>
                    {Array.isArray(result.risk_assessment.risk_factors) && result.risk_assessment.risk_factors.length > 0 && (
                      <ul className="space-y-1">
                        {result.risk_assessment.risk_factors.map((f, i) => (
                          <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <HiOutlineExclamationTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />{f}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                {/* Final Recommendation */}
                {result.final_recommendation && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Final Recommendation</CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4">
                      {renderMarkdown(result.final_recommendation)}
                    </CardContent>
                  </Card>
                )}
              </div>
            </ScrollArea>
          ) : (
            <Card className="bg-card border-border">
              <CardContent className="py-16 flex flex-col items-center justify-center text-center">
                <HiOutlineBanknotes className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">No compensation analysis yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">Enter role details and budget parameters to get market-competitive compensation recommendations.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
