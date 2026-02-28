'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { HiOutlineDocumentText, HiOutlineArrowDownTray, HiOutlineClipboardDocument, HiOutlineCheckCircle } from 'react-icons/hi2'
import { FiLoader } from 'react-icons/fi'

const AGENT_ID = '69a233335774a33f3b46b62f'

interface OfferSummary {
  candidate_name: string
  role: string
  department: string
  start_date: string
  base_salary: number
  bonus: string
  equity: string
  benefits: string
  reporting_to: string
  location: string
}

interface OfferResult {
  offer_letter_content: string
  offer_summary: OfferSummary
  metadata: {
    generated_date: string
    valid_until: string
    version: string
  }
  artifact_files: { file_url: string }[]
}

interface OfferSectionProps {
  offerResult: OfferResult | null
  setOfferResult: (r: OfferResult | null) => void
  negotiationResults: any
  setActiveAgentId: (id: string | null) => void
  sampleMode: boolean
}

function formatCurrency(value: number) {
  if (!value && value !== 0) return '$0'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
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
        if (!line.trim()) return <div key={i} className="h-2" />
        return <p key={i} className="text-sm leading-relaxed">{line}</p>
      })}
    </div>
  )
}

export default function OfferSection({
  offerResult,
  setOfferResult,
  negotiationResults,
  setActiveAgentId,
  sampleMode,
}: OfferSectionProps) {
  const [formData, setFormData] = useState({
    candidateName: '',
    roleTitle: '',
    department: '',
    startDate: '',
    baseSalary: '',
    bonus: '',
    equity: '',
    benefits: '',
    reportingTo: '',
    location: '',
    specialTerms: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [prefilled, setPrefilled] = useState(false)

  const prefillFromNegotiation = () => {
    if (!negotiationResults) return
    const offer = negotiationResults?.recommended_offer
    setFormData(prev => ({
      ...prev,
      roleTitle: negotiationResults?.role ?? prev.roleTitle,
      location: negotiationResults?.location ?? prev.location,
      baseSalary: offer?.base_salary ? String(offer.base_salary) : prev.baseSalary,
      bonus: offer?.bonus ? String(offer.bonus) : prev.bonus,
      equity: offer?.equity ?? prev.equity,
      benefits: Array.isArray(offer?.benefits) ? offer.benefits.join(', ') : prev.benefits,
    }))
    setPrefilled(true)
  }

  const handleGenerate = async () => {
    if (!formData.candidateName.trim() || !formData.roleTitle.trim()) {
      setError('Please enter at least the candidate name and role title.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const message = `Generate a formal offer letter with the following details:
Candidate Name: ${formData.candidateName}
Role: ${formData.roleTitle}
Department: ${formData.department || 'Engineering'}
Start Date: ${formData.startDate || 'TBD'}
Base Salary: $${formData.baseSalary || '0'}
Bonus: ${formData.bonus || 'N/A'}
Equity: ${formData.equity || 'N/A'}
Benefits: ${formData.benefits || 'Standard package'}
Reporting To: ${formData.reportingTo || 'Hiring Manager'}
Location: ${formData.location || 'Remote'}
${formData.specialTerms ? `Special Terms: ${formData.specialTerms}` : ''}`

    try {
      const res = await callAIAgent(message, AGENT_ID)
      if (!res.success) {
        setError(res.error ?? 'Failed to generate offer letter.')
        return
      }
      const data = res.response?.result
      if (!data) {
        setError('No data returned.')
        return
      }

      const files = Array.isArray(res?.module_outputs?.artifact_files) ? res.module_outputs.artifact_files : []

      const offerRes: OfferResult = {
        offer_letter_content: data?.offer_letter_content ?? '',
        offer_summary: {
          candidate_name: data?.offer_summary?.candidate_name ?? formData.candidateName,
          role: data?.offer_summary?.role ?? formData.roleTitle,
          department: data?.offer_summary?.department ?? formData.department,
          start_date: data?.offer_summary?.start_date ?? formData.startDate,
          base_salary: data?.offer_summary?.base_salary ?? Number(formData.baseSalary) || 0,
          bonus: data?.offer_summary?.bonus ?? formData.bonus,
          equity: data?.offer_summary?.equity ?? formData.equity,
          benefits: data?.offer_summary?.benefits ?? formData.benefits,
          reporting_to: data?.offer_summary?.reporting_to ?? formData.reportingTo,
          location: data?.offer_summary?.location ?? formData.location,
        },
        metadata: {
          generated_date: data?.metadata?.generated_date ?? '',
          valid_until: data?.metadata?.valid_until ?? '',
          version: data?.metadata?.version ?? '1.0',
        },
        artifact_files: files,
      }
      setOfferResult(offerRes)
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleCopy = async () => {
    if (offerResult?.offer_letter_content) {
      const success = await copyToClipboard(offerResult.offer_letter_content)
      if (success) {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Offer Letter Generation</h1>
        <p className="text-sm text-muted-foreground mt-1">Generate professional offer letters with customized terms</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Offer Details</CardTitle>
              {negotiationResults && !prefilled && (
                <Button variant="outline" size="sm" onClick={prefillFromNegotiation} className="text-xs">
                  Pre-fill from Negotiation
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Candidate Name *</Label>
                <Input placeholder="Full name" value={formData.candidateName} onChange={(e) => setFormData(prev => ({ ...prev, candidateName: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Role Title *</Label>
                <Input placeholder="e.g. Senior Engineer" value={formData.roleTitle} onChange={(e) => setFormData(prev => ({ ...prev, roleTitle: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Department</Label>
                <Input placeholder="e.g. Engineering" value={formData.department} onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Start Date</Label>
                <Input type="date" value={formData.startDate} onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Base Salary ($)</Label>
                <Input type="number" placeholder="150000" value={formData.baseSalary} onChange={(e) => setFormData(prev => ({ ...prev, baseSalary: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Bonus</Label>
                <Input placeholder="e.g. 15% annual" value={formData.bonus} onChange={(e) => setFormData(prev => ({ ...prev, bonus: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Equity</Label>
                <Input placeholder="e.g. 10,000 RSUs" value={formData.equity} onChange={(e) => setFormData(prev => ({ ...prev, equity: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Benefits</Label>
                <Input placeholder="e.g. Health, 401k, PTO" value={formData.benefits} onChange={(e) => setFormData(prev => ({ ...prev, benefits: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Reporting To</Label>
                <Input placeholder="Manager name" value={formData.reportingTo} onChange={(e) => setFormData(prev => ({ ...prev, reportingTo: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Location</Label>
                <Input placeholder="e.g. Remote" value={formData.location} onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Special Terms</Label>
              <Textarea placeholder="Any additional terms or conditions..." value={formData.specialTerms} onChange={(e) => setFormData(prev => ({ ...prev, specialTerms: e.target.value }))} className="mt-1" />
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}

            <Button onClick={handleGenerate} disabled={loading} className="w-full">
              {loading ? (
                <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Generating offer letter...</>
              ) : (
                <><HiOutlineDocumentText className="mr-2 h-4 w-4" /> Generate Offer Letter</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-4">
          {offerResult ? (
            <ScrollArea className="h-[calc(100vh-240px)]">
              <div className="space-y-4 pr-3">
                {/* Offer Summary */}
                <Card className="bg-card border-border">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Offer Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Candidate</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.candidate_name || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Role</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.role || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Department</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.department || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Start Date</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.start_date || 'TBD'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Base Salary</p>
                        <p className="text-sm font-semibold text-emerald-600">{formatCurrency(offerResult.offer_summary?.base_salary ?? 0)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Bonus</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.bonus || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Equity</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.equity || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Location</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.location || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Reporting To</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.reporting_to || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Benefits</p>
                        <p className="text-sm font-medium">{offerResult.offer_summary?.benefits || 'N/A'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Offer Letter Content */}
                {offerResult.offer_letter_content && (
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold">Offer Letter</CardTitle>
                        <Button variant="outline" size="sm" onClick={handleCopy} className="text-xs">
                          {copied ? (
                            <><HiOutlineCheckCircle className="mr-1 h-3.5 w-3.5 text-emerald-500" /> Copied</>
                          ) : (
                            <><HiOutlineClipboardDocument className="mr-1 h-3.5 w-3.5" /> Copy</>
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="px-5 pb-4">
                      <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
                        {renderMarkdown(offerResult.offer_letter_content)}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Download Files */}
                {Array.isArray(offerResult.artifact_files) && offerResult.artifact_files.length > 0 && (
                  <Card className="bg-card border-border">
                    <CardContent className="py-4 px-5">
                      <p className="text-sm font-medium mb-2">Download Files</p>
                      <div className="space-y-2">
                        {offerResult.artifact_files.map((f, i) => (
                          <a key={i} href={f.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-2 rounded-lg bg-muted/40 hover:bg-muted transition-colors">
                            <HiOutlineArrowDownTray className="h-4 w-4 text-blue-500" />
                            <span className="text-sm text-blue-600 hover:underline truncate">{f.file_url?.split('/').pop() || `offer-letter-${i + 1}.pdf`}</span>
                          </a>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Metadata */}
                {(offerResult.metadata?.generated_date || offerResult.metadata?.valid_until) && (
                  <Card className="bg-card border-border">
                    <CardContent className="py-3 px-5">
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        {offerResult.metadata.generated_date && <span>Generated: {offerResult.metadata.generated_date}</span>}
                        {offerResult.metadata.valid_until && <span>Valid Until: {offerResult.metadata.valid_until}</span>}
                        {offerResult.metadata.version && <span>Version: {offerResult.metadata.version}</span>}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </ScrollArea>
          ) : (
            <Card className="bg-card border-border">
              <CardContent className="py-16 flex flex-col items-center justify-center text-center">
                <HiOutlineDocumentText className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">No offer letter generated yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">Fill in the offer details and click &quot;Generate Offer Letter&quot; to create a professional offer document.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
