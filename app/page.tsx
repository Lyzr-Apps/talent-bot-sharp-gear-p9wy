'use client'

import React, { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  HiOutlineHome,
  HiOutlineMagnifyingGlass,
  HiOutlineScale,
  HiOutlineChatBubbleLeftRight,
  HiOutlineCalendarDays,
  HiOutlineDocumentMagnifyingGlass,
  HiOutlineBanknotes,
  HiOutlineDocumentText,
  HiOutlineBars3,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { FiCpu } from 'react-icons/fi'

import DashboardSection from './sections/DashboardSection'
import SourcingSection from './sections/SourcingSection'
import MatchingSection from './sections/MatchingSection'
import EvaluationSection from './sections/EvaluationSection'
import SchedulingSection from './sections/SchedulingSection'
import AnalysisSection from './sections/AnalysisSection'
import NegotiationSection from './sections/NegotiationSection'
import OfferSection from './sections/OfferSection'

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

const AGENTS = [
  { id: '69a23331bcf11839478254ec', name: 'Candidate Sourcing', section: 'sourcing' },
  { id: '69a233316688d7fdfe2a0010', name: 'Candidate Matching', section: 'matching' },
  { id: '69a233317e35e3f1981aa5f8', name: 'Candidate Evaluation', section: 'evaluation' },
  { id: '69a23346bcf11839478254f0', name: 'Interview Scheduler', section: 'scheduling' },
  { id: '69a23332bcf11839478254ee', name: 'Interview Analysis', section: 'analysis' },
  { id: '69a23333bf1c1e2382dd5f5c', name: 'Compensation Negotiation', section: 'negotiation' },
  { id: '69a233335774a33f3b46b62f', name: 'Offer Letter', section: 'offers' },
]

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: HiOutlineHome },
  { key: 'sourcing', label: 'Sourcing', icon: HiOutlineMagnifyingGlass },
  { key: 'matching', label: 'Matching', icon: HiOutlineScale },
  { key: 'evaluation', label: 'Evaluation', icon: HiOutlineChatBubbleLeftRight },
  { key: 'scheduling', label: 'Scheduling', icon: HiOutlineCalendarDays },
  { key: 'analysis', label: 'Analysis', icon: HiOutlineDocumentMagnifyingGlass },
  { key: 'negotiation', label: 'Negotiation', icon: HiOutlineBanknotes },
  { key: 'offers', label: 'Offers', icon: HiOutlineDocumentText },
]

export default function Page() {
  // Pipeline state
  const [sourcedCandidates, setSourcedCandidates] = useState<any[]>([])
  const [selectedForMatching, setSelectedForMatching] = useState<any[]>([])
  const [rankedCandidates, setRankedCandidates] = useState<any[]>([])
  const [selectedForScreening, setSelectedForScreening] = useState<any[]>([])
  const [evaluationResults, setEvaluationResults] = useState<any[]>([])
  const [scheduledInterviews, setScheduledInterviews] = useState<any[]>([])
  const [analysisResults, setAnalysisResults] = useState<any[]>([])
  const [negotiationResults, setNegotiationResults] = useState<any>(null)
  const [offerResult, setOfferResult] = useState<any>(null)
  const [jobDescription, setJobDescription] = useState('')

  // UI state
  const [activeSection, setActiveSection] = useState('dashboard')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const pipelineCounts: Record<string, number> = {
    dashboard: 0,
    sourcing: sourcedCandidates.length,
    matching: rankedCandidates.length,
    evaluation: evaluationResults.length,
    scheduling: scheduledInterviews.length,
    analysis: analysisResults.length,
    negotiation: negotiationResults ? 1 : 0,
    offers: offerResult ? 1 : 0,
  }

  const sectionLabels: Record<string, string> = {
    dashboard: 'Dashboard',
    sourcing: 'Candidate Sourcing',
    matching: 'Candidate Matching',
    evaluation: 'Candidate Evaluation',
    scheduling: 'Interview Scheduling',
    analysis: 'Interview Analysis',
    negotiation: 'Compensation Negotiation',
    offers: 'Offer Letter Generation',
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <DashboardSection
            pipelineCounts={{
              sourced: sourcedCandidates.length,
              matched: rankedCandidates.length,
              screened: evaluationResults.length,
              scheduled: scheduledInterviews.length,
              analyzed: analysisResults.length,
              negotiated: negotiationResults ? 1 : 0,
              offers: offerResult ? 1 : 0,
            }}
            sampleMode={sampleMode}
          />
        )
      case 'sourcing':
        return (
          <SourcingSection
            sourcedCandidates={sourcedCandidates}
            setSourcedCandidates={setSourcedCandidates}
            selectedForMatching={selectedForMatching}
            setSelectedForMatching={setSelectedForMatching}
            jobDescription={jobDescription}
            setJobDescription={setJobDescription}
            setActiveSection={setActiveSection}
            setActiveAgentId={setActiveAgentId}
            sampleMode={sampleMode}
          />
        )
      case 'matching':
        return (
          <MatchingSection
            selectedForMatching={selectedForMatching}
            rankedCandidates={rankedCandidates}
            setRankedCandidates={setRankedCandidates}
            selectedForScreening={selectedForScreening}
            setSelectedForScreening={setSelectedForScreening}
            jobDescription={jobDescription}
            setActiveSection={setActiveSection}
            setActiveAgentId={setActiveAgentId}
            sampleMode={sampleMode}
          />
        )
      case 'evaluation':
        return (
          <EvaluationSection
            selectedForScreening={selectedForScreening}
            evaluationResults={evaluationResults}
            setEvaluationResults={setEvaluationResults}
            setActiveAgentId={setActiveAgentId}
            sampleMode={sampleMode}
          />
        )
      case 'scheduling':
        return (
          <SchedulingSection
            scheduledInterviews={scheduledInterviews}
            setScheduledInterviews={setScheduledInterviews}
            setActiveAgentId={setActiveAgentId}
            sampleMode={sampleMode}
          />
        )
      case 'analysis':
        return (
          <AnalysisSection
            analysisResults={analysisResults}
            setAnalysisResults={setAnalysisResults}
            setActiveAgentId={setActiveAgentId}
            sampleMode={sampleMode}
          />
        )
      case 'negotiation':
        return (
          <NegotiationSection
            negotiationResults={negotiationResults}
            setNegotiationResults={setNegotiationResults}
            setActiveAgentId={setActiveAgentId}
            sampleMode={sampleMode}
          />
        )
      case 'offers':
        return (
          <OfferSection
            offerResult={offerResult}
            setOfferResult={setOfferResult}
            negotiationResults={negotiationResults}
            setActiveAgentId={setActiveAgentId}
            sampleMode={sampleMode}
          />
        )
      default:
        return null
    }
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Sidebar */}
        <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-[260px] bg-[hsl(var(--sidebar-background))] border-r border-[hsl(var(--sidebar-border))] flex flex-col transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
          {/* Brand */}
          <div className="px-5 py-5 flex items-center justify-between">
            <div>
              <h1 className="text-sm font-bold text-foreground tracking-tight leading-tight">Talent Acquisition</h1>
              <p className="text-xs text-muted-foreground mt-0.5">Command Center</p>
            </div>
            <button className="lg:hidden p-1" onClick={() => setSidebarOpen(false)}>
              <HiOutlineXMark className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          <Separator />

          {/* Navigation */}
          <ScrollArea className="flex-1 px-3 py-3">
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.key
                const count = pipelineCounts[item.key] ?? 0
                const Icon = item.icon
                return (
                  <button
                    key={item.key}
                    onClick={() => {
                      setActiveSection(item.key)
                      setSidebarOpen(false)
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${isActive ? 'bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-accent-foreground))] font-medium' : 'text-muted-foreground hover:bg-[hsl(var(--sidebar-accent))]/50 hover:text-foreground'}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {count > 0 && (
                      <Badge variant="secondary" className="text-[10px] h-5 min-w-[20px] flex items-center justify-center px-1.5">{count}</Badge>
                    )}
                  </button>
                )
              })}
            </nav>
          </ScrollArea>

          <Separator />

          {/* Agent Status */}
          <div className="px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">AI Agents</p>
            <div className="space-y-1">
              {AGENTS.map((agent) => (
                <div key={agent.id} className="flex items-center gap-2 px-1 py-0.5">
                  <div className={`h-1.5 w-1.5 rounded-full shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <span className={`text-[11px] truncate ${activeAgentId === agent.id ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>{agent.name}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 flex flex-col">
          {/* Top Bar */}
          <header className="h-14 border-b border-border flex items-center justify-between px-4 lg:px-6 shrink-0 bg-background">
            <div className="flex items-center gap-3">
              <button className="lg:hidden p-1.5 rounded-lg hover:bg-muted" onClick={() => setSidebarOpen(true)}>
                <HiOutlineBars3 className="h-5 w-5 text-foreground" />
              </button>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Home</span>
                <span className="text-muted-foreground">/</span>
                <span className="font-medium text-foreground">{sectionLabels[activeSection] ?? 'Dashboard'}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {activeAgentId && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <FiCpu className="h-3 w-3 animate-pulse" />
                  <span className="font-medium">Agent active</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Sample Data</span>
                <Switch checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </div>
          </header>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 lg:p-6">
            {renderSection()}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
