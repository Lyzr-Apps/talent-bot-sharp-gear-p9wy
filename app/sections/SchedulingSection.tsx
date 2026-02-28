'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { HiOutlineCalendarDays, HiOutlineEnvelope, HiOutlineLink, HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineClock, HiOutlineMapPin } from 'react-icons/hi2'
import { FiLoader, FiPlus, FiX } from 'react-icons/fi'

const AGENT_ID = '69a23346bcf11839478254f0'

interface EventDetails {
  date: string
  time: string
  duration: string
  meeting_link: string
  location: string
  attendees: string[]
}

interface EmailSent {
  recipient: string
  status: string
  subject: string
}

interface ScheduleResult {
  scheduled: boolean
  event_details: EventDetails
  emails_sent: EmailSent[]
  confirmation_message: string
  calendar_event_id: string
}

interface SchedulingSectionProps {
  scheduledInterviews: ScheduleResult[]
  setScheduledInterviews: (s: ScheduleResult[]) => void
  setActiveAgentId: (id: string | null) => void
  sampleMode: boolean
}

export default function SchedulingSection({
  scheduledInterviews,
  setScheduledInterviews,
  setActiveAgentId,
  sampleMode,
}: SchedulingSectionProps) {
  const [formData, setFormData] = useState({
    candidateName: '',
    candidateEmail: '',
    dateFrom: '',
    dateTo: '',
    duration: '60',
    interviewType: 'Technical',
    notes: '',
  })
  const [interviewerEmails, setInterviewerEmails] = useState<string[]>([])
  const [emailInput, setEmailInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [latestResult, setLatestResult] = useState<ScheduleResult | null>(null)

  const addInterviewerEmail = () => {
    const email = emailInput.trim()
    if (email && !interviewerEmails.includes(email)) {
      setInterviewerEmails(prev => [...prev, email])
      setEmailInput('')
    }
  }

  const removeInterviewerEmail = (email: string) => {
    setInterviewerEmails(prev => prev.filter(e => e !== email))
  }

  const handleSchedule = async () => {
    if (!formData.candidateName.trim() || !formData.candidateEmail.trim()) {
      setError('Please enter candidate name and email.')
      return
    }
    if (interviewerEmails.length === 0) {
      setError('Please add at least one interviewer email.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const message = `Schedule an interview with the following details:
Candidate: ${formData.candidateName}
Candidate Email: ${formData.candidateEmail}
Interviewer Emails: ${interviewerEmails.join(', ')}
Preferred Date Range: ${formData.dateFrom || 'Next available'} to ${formData.dateTo || 'Within 2 weeks'}
Duration: ${formData.duration} minutes
Interview Type: ${formData.interviewType}
${formData.notes ? `Additional Notes: ${formData.notes}` : ''}`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (!result.success) {
        setError(result.error ?? 'Failed to schedule interview.')
        return
      }
      const data = result.response?.result
      if (!data) {
        setError('No scheduling data returned.')
        return
      }
      const schedResult: ScheduleResult = {
        scheduled: data?.scheduled ?? false,
        event_details: {
          date: data?.event_details?.date ?? '',
          time: data?.event_details?.time ?? '',
          duration: data?.event_details?.duration ?? `${formData.duration} minutes`,
          meeting_link: data?.event_details?.meeting_link ?? '',
          location: data?.event_details?.location ?? '',
          attendees: Array.isArray(data?.event_details?.attendees) ? data.event_details.attendees : [],
        },
        emails_sent: Array.isArray(data?.emails_sent) ? data.emails_sent : [],
        confirmation_message: data?.confirmation_message ?? '',
        calendar_event_id: data?.calendar_event_id ?? '',
      }
      setLatestResult(schedResult)
      setScheduledInterviews([...scheduledInterviews, schedResult])
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Interview Scheduling</h1>
        <p className="text-sm text-muted-foreground mt-1">Schedule interviews with calendar integration and automated email invitations</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Schedule Interview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Candidate Name *</Label>
                <Input placeholder="Full name" value={formData.candidateName} onChange={(e) => setFormData(prev => ({ ...prev, candidateName: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Candidate Email *</Label>
                <Input type="email" placeholder="candidate@email.com" value={formData.candidateEmail} onChange={(e) => setFormData(prev => ({ ...prev, candidateEmail: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Interviewer Emails *</Label>
              <div className="flex gap-2 mt-1">
                <Input type="email" placeholder="interviewer@company.com" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addInterviewerEmail())} className="flex-1" />
                <Button type="button" variant="outline" size="icon" onClick={addInterviewerEmail}>
                  <FiPlus className="h-4 w-4" />
                </Button>
              </div>
              {interviewerEmails.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {interviewerEmails.map(email => (
                    <Badge key={email} variant="secondary" className="text-xs flex items-center gap-1">
                      {email}
                      <FiX className="h-3 w-3 cursor-pointer" onClick={() => removeInterviewerEmail(email)} />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Date From</Label>
                <Input type="date" value={formData.dateFrom} onChange={(e) => setFormData(prev => ({ ...prev, dateFrom: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Date To</Label>
                <Input type="date" value={formData.dateTo} onChange={(e) => setFormData(prev => ({ ...prev, dateTo: e.target.value }))} className="mt-1" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Duration</Label>
                <Select value={formData.duration} onValueChange={(v) => setFormData(prev => ({ ...prev, duration: v }))}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">60 minutes</SelectItem>
                    <SelectItem value="90">90 minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Interview Type</Label>
                <Select value={formData.interviewType} onValueChange={(v) => setFormData(prev => ({ ...prev, interviewType: v }))}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Technical">Technical</SelectItem>
                    <SelectItem value="Behavioral">Behavioral</SelectItem>
                    <SelectItem value="Culture Fit">Culture Fit</SelectItem>
                    <SelectItem value="Final Round">Final Round</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Additional Notes</Label>
              <Textarea placeholder="Any additional information for the interview..." value={formData.notes} onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))} className="mt-1" />
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}

            <Button onClick={handleSchedule} disabled={loading} className="w-full">
              {loading ? (
                <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Scheduling interview...</>
              ) : (
                <><HiOutlineCalendarDays className="mr-2 h-4 w-4" /> Schedule Interview</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-4">
          {latestResult ? (
            <>
              {/* Event Details */}
              <Card className="bg-card border-border">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-semibold">Interview Scheduled</CardTitle>
                    <Badge className={latestResult.scheduled ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                      {latestResult.scheduled ? 'Confirmed' : 'Pending'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2">
                      <HiOutlineCalendarDays className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Date</p>
                        <p className="text-sm font-medium">{latestResult.event_details?.date || 'TBD'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <HiOutlineClock className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Time</p>
                        <p className="text-sm font-medium">{latestResult.event_details?.time || 'TBD'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <HiOutlineClock className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Duration</p>
                        <p className="text-sm font-medium">{latestResult.event_details?.duration || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <HiOutlineMapPin className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Location</p>
                        <p className="text-sm font-medium">{latestResult.event_details?.location || 'Remote'}</p>
                      </div>
                    </div>
                  </div>
                  {latestResult.event_details?.meeting_link && (
                    <div className="flex items-center gap-2 pt-1">
                      <HiOutlineLink className="h-4 w-4 text-blue-500" />
                      <a href={latestResult.event_details.meeting_link} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline truncate">
                        {latestResult.event_details.meeting_link}
                      </a>
                    </div>
                  )}
                  {Array.isArray(latestResult.event_details?.attendees) && latestResult.event_details.attendees.length > 0 && (
                    <div className="pt-1">
                      <p className="text-xs text-muted-foreground mb-1">Attendees</p>
                      <div className="flex flex-wrap gap-1">
                        {latestResult.event_details.attendees.map((a, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{a}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {latestResult.calendar_event_id && (
                    <p className="text-xs text-muted-foreground pt-1">Calendar Event ID: {latestResult.calendar_event_id}</p>
                  )}
                </CardContent>
              </Card>

              {/* Emails Sent */}
              {Array.isArray(latestResult.emails_sent) && latestResult.emails_sent.length > 0 && (
                <Card className="bg-card border-border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">Email Notifications</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {latestResult.emails_sent.map((e, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/40">
                        <div className="flex items-center gap-2">
                          <HiOutlineEnvelope className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">{e.recipient}</p>
                            {e.subject && <p className="text-xs text-muted-foreground">{e.subject}</p>}
                          </div>
                        </div>
                        {e.status?.toLowerCase() === 'sent' || e.status?.toLowerCase() === 'delivered' ? (
                          <HiOutlineCheckCircle className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <HiOutlineXCircle className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {latestResult.confirmation_message && (
                <Card className="bg-card border-border">
                  <CardContent className="py-3 px-5">
                    <p className="text-sm text-muted-foreground">{latestResult.confirmation_message}</p>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card className="bg-card border-border">
              <CardContent className="py-16 flex flex-col items-center justify-center text-center">
                <HiOutlineCalendarDays className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">No interviews scheduled yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">Fill out the form to schedule an interview. The system will create calendar events and send email invitations automatically.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
