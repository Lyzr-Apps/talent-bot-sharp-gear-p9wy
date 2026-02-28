'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { HiOutlineBriefcase, HiOutlineUserGroup, HiOutlineCalendar, HiOutlineDocumentText } from 'react-icons/hi2'

interface DashboardSectionProps {
  pipelineCounts: {
    sourced: number
    matched: number
    screened: number
    scheduled: number
    analyzed: number
    negotiated: number
    offers: number
  }
  sampleMode: boolean
}

const sampleActivity = [
  { action: '5 candidates sourced for Senior React Developer', time: '2 hours ago', type: 'sourced' },
  { action: 'Interview scheduled with Sarah Chen for Engineering Manager', time: '3 hours ago', type: 'scheduled' },
  { action: 'Offer letter generated for Michael Torres - Staff Engineer', time: '5 hours ago', type: 'offer' },
  { action: '3 candidates matched for Product Designer role', time: '6 hours ago', type: 'matched' },
  { action: 'Screening completed for James Park - 87/100 score', time: '1 day ago', type: 'screened' },
]

const sampleRoles = [
  { role: 'Senior React Developer', department: 'Engineering', stage: 'Sourcing', candidates: 12, updated: '2 hours ago' },
  { role: 'Engineering Manager', department: 'Engineering', stage: 'Interviewing', candidates: 3, updated: '3 hours ago' },
  { role: 'Product Designer', department: 'Design', stage: 'Matching', candidates: 8, updated: '6 hours ago' },
  { role: 'Staff Engineer', department: 'Platform', stage: 'Offer', candidates: 1, updated: '5 hours ago' },
  { role: 'Data Scientist', department: 'ML/AI', stage: 'Screening', candidates: 5, updated: '1 day ago' },
]

export default function DashboardSection({ pipelineCounts, sampleMode }: DashboardSectionProps) {
  const counts = sampleMode
    ? { sourced: 34, matched: 18, screened: 9, scheduled: 6, analyzed: 4, negotiated: 2, offers: 1 }
    : pipelineCounts

  const totalCandidates = counts.sourced + counts.matched + counts.screened
  const interviewsThisWeek = sampleMode ? 6 : counts.scheduled
  const offersPending = sampleMode ? 2 : counts.offers

  const pipelineStages = [
    { label: 'Sourced', count: counts.sourced, color: 'bg-blue-500' },
    { label: 'Matched', count: counts.matched, color: 'bg-indigo-500' },
    { label: 'Screened', count: counts.screened, color: 'bg-violet-500' },
    { label: 'Scheduled', count: counts.scheduled, color: 'bg-purple-500' },
    { label: 'Analyzed', count: counts.analyzed, color: 'bg-fuchsia-500' },
    { label: 'Offered', count: counts.offers, color: 'bg-emerald-500' },
  ]

  const maxCount = Math.max(...pipelineStages.map(s => s.count), 1)

  const stageColorMap: Record<string, string> = {
    Sourcing: 'bg-blue-100 text-blue-700',
    Matching: 'bg-indigo-100 text-indigo-700',
    Screening: 'bg-violet-100 text-violet-700',
    Interviewing: 'bg-purple-100 text-purple-700',
    Offer: 'bg-emerald-100 text-emerald-700',
  }

  const activityTypeColor: Record<string, string> = {
    sourced: 'border-l-blue-500',
    matched: 'border-l-indigo-500',
    screened: 'border-l-violet-500',
    scheduled: 'border-l-purple-500',
    offer: 'border-l-emerald-500',
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Recruitment pipeline overview and recent activity</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Open Roles</p>
                <p className="text-3xl font-bold text-foreground mt-1">{sampleMode ? 5 : Math.max(1, Object.values(counts).filter(v => v > 0).length)}</p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-blue-50 flex items-center justify-center">
                <HiOutlineBriefcase className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Active Candidates</p>
                <p className="text-3xl font-bold text-foreground mt-1">{totalCandidates}</p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-indigo-50 flex items-center justify-center">
                <HiOutlineUserGroup className="h-5 w-5 text-indigo-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Interviews This Week</p>
                <p className="text-3xl font-bold text-foreground mt-1">{interviewsThisWeek}</p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-purple-50 flex items-center justify-center">
                <HiOutlineCalendar className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Offers Pending</p>
                <p className="text-3xl font-bold text-foreground mt-1">{offersPending}</p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                <HiOutlineDocumentText className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pipeline Funnel */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Recruitment Pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-3 h-40">
            {pipelineStages.map((stage) => (
              <div key={stage.label} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-lg font-bold text-foreground">{stage.count}</span>
                <div className="w-full rounded-t-md relative" style={{ height: `${Math.max(8, (stage.count / maxCount) * 100)}%` }}>
                  <div className={`absolute inset-0 rounded-t-md ${stage.color} opacity-80`} />
                </div>
                <span className="text-xs text-muted-foreground font-medium text-center">{stage.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {sampleMode ? (
              <ScrollArea className="h-[240px]">
                <div className="space-y-3">
                  {sampleActivity.map((item, i) => (
                    <div key={i} className={`border-l-2 ${activityTypeColor[item.type] ?? 'border-l-gray-300'} pl-3 py-1`}>
                      <p className="text-sm text-foreground">{item.action}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.time}</p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center justify-center h-[240px] text-center">
                <HiOutlineCalendar className="h-8 w-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">No recent activity yet.</p>
                <p className="text-xs text-muted-foreground mt-1">Start sourcing candidates to see activity here.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Open Roles Table */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Open Roles</CardTitle>
          </CardHeader>
          <CardContent>
            {sampleMode ? (
              <ScrollArea className="h-[240px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Role</TableHead>
                      <TableHead className="text-xs">Stage</TableHead>
                      <TableHead className="text-xs text-right">Candidates</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sampleRoles.map((role, i) => (
                      <TableRow key={i}>
                        <TableCell className="py-2">
                          <div>
                            <p className="text-sm font-medium">{role.role}</p>
                            <p className="text-xs text-muted-foreground">{role.department}</p>
                          </div>
                        </TableCell>
                        <TableCell className="py-2">
                          <Badge variant="secondary" className={`text-xs ${stageColorMap[role.stage] ?? ''}`}>
                            {role.stage}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-2 text-right text-sm">{role.candidates}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center justify-center h-[240px] text-center">
                <HiOutlineBriefcase className="h-8 w-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">No open roles tracked yet.</p>
                <p className="text-xs text-muted-foreground mt-1">Roles will appear as you use the pipeline.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
