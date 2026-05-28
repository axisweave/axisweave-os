import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{
    leadId: string
  }>
}

async function updateLead(formData: FormData) {
  'use server'

  const supabase = await createClient()
  const leadId = String(formData.get('lead_id') || '')

  if (!leadId || Number.isNaN(Number(leadId))) {
    throw new Error('Invalid lead ID')
  }

  const leadStage = String(formData.get('lead_stage') || 'not_contacted')
  const leadTier = String(formData.get('lead_tier') || 'B1')
  const nextAction = String(formData.get('next_action') || '')
  const notes = String(formData.get('notes') || '')
  const owner = String(formData.get('owner') || '')
  const nextFollowupDate = String(formData.get('next_followup_date') || '')
  const rawFollowupStatus = String(formData.get('followup_status') || 'pending')
  const interestStatus = String(formData.get('interest_status') || 'unknown')
  const qualificationStatus = String(
    formData.get('qualification_status') || 'imported_raw'
  )
  const closedReason = String(formData.get('closed_reason') || '').trim()
  const closedReasonNote = String(
    formData.get('closed_reason_note') || ''
  ).trim()

 const leadStatusMap: Record<string, string> = {
  raw: 'raw_data',
  not_contacted: 'raw_data',
  contacted: 'outreach_sent',
  meeting: 'meeting_scheduled',
  proposal: 'proposal_sent',
  negotiation: 'negotiation',
  won: 'won',
  lost: 'lost',
}

const leadStatus = leadStatusMap[leadStage] || 'raw_data'
  const followupStatus = leadStage === 'lost' ? 'done' : rawFollowupStatus

  if (leadStage === 'lost' && !closedReason) {
    throw new Error('Closed reason is required when lead stage is lost')
  }

  const { error } = await supabase
    .from('crm_leads')
    .update({
      lead_stage: leadStage,
      lead_tier: leadTier,
      next_action: nextAction,
      notes,
      owner,
      next_followup_date: nextFollowupDate || null,
      followup_status: followupStatus,
      interest_status: interestStatus,
      qualification_status: qualificationStatus,
      lead_status: leadStatus,
      closed_reason: leadStage === 'lost' ? closedReason : null,
      closed_reason_note: leadStage === 'lost' ? closedReasonNote : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', Number(leadId))

  if (error) {
    throw new Error(error.message)
  }

  await supabase.from('crm_lead_activities').insert({
    lead_id: Number(leadId),
    activity_type: 'lead_updated',
    activity_title: 'Lead updated',
    activity_body: `Qualification: ${qualificationStatus}, Stage: ${leadStage}, Lead Status: ${leadStatus}, Closed Reason: ${
      closedReason || 'none'
    }, Interest: ${interestStatus}, Priority: ${leadTier}, Follow-up: ${
      nextFollowupDate || 'none'
    }`,
    actor: owner || 'Unknown',
  })

  revalidatePath(`/inside/crm/leads/${leadId}`)
  redirect(`/inside/crm/leads/${leadId}`)
}

async function addContact(formData: FormData) {
  'use server'

  const supabase = await createClient()

  const leadId = String(formData.get('lead_id') || '')
  const companyId = Number(formData.get('company_id'))
  const contactName = String(formData.get('contact_name') || '')
  const jobTitle = String(formData.get('job_title') || '')
  const email = String(formData.get('email') || '')
  const phone = String(formData.get('phone') || '')
  const linkedinUrl = String(formData.get('linkedin_url') || '')
  const notes = String(formData.get('notes') || '')
  const isPrimary = formData.get('is_primary') === 'on'

  if (!companyId || !contactName) {
    throw new Error('Company ID and contact name are required')
  }

  if (isPrimary) {
    await supabase
      .from('crm_contacts')
      .update({ is_primary: false })
      .eq('company_id', companyId)
  }

  const { error } = await supabase.from('crm_contacts').insert({
    company_id: companyId,
    contact_name: contactName,
    job_title: jobTitle,
    email,
    phone,
    linkedin_url: linkedinUrl,
    notes,
    is_primary: isPrimary,
    source: 'manual',
    contact_status: 'new',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  })

  if (error) {
    throw new Error(error.message)
  }

  await supabase.from('crm_lead_activities').insert({
    lead_id: Number(leadId),
    activity_type: 'contact_added',
    activity_title: 'Contact added',
    activity_body: `${contactName}${jobTitle ? ` · ${jobTitle}` : ''}`,
    actor: 'Manual',
  })

  revalidatePath(`/inside/crm/leads/${leadId}`)
  redirect(`/inside/crm/leads/${leadId}`)
}

async function addActivity(formData: FormData) {
  'use server'

  const supabase = await createClient()

  const leadId = Number(formData.get('lead_id'))
  const activityType = String(formData.get('activity_type') || 'note_added')
  const activityTitle = String(formData.get('activity_title') || '')
  const activityBody = String(formData.get('activity_body') || '')
  const actor = String(formData.get('actor') || 'Manual')

  const { data, error } = await supabase
    .from('crm_lead_activities')
    .insert({
      lead_id: leadId,
      activity_type: activityType,
      activity_title: activityTitle,
      activity_body: activityBody,
      actor,
    })
    .select('*')
    .single()

  console.log('Manual activity saved:', data)
  console.log('Manual activity error:', error)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath(`/inside/crm/leads/${leadId}`)
  redirect(`/inside/crm/leads/${leadId}`)
}

export default async function LeadDetailPage({ params }: PageProps) {
  const { leadId } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: appUser } = await supabase
    .from('app_users')
    .select('full_name, role')
    .eq('id', user?.id)
    .single()

  const { data: lead, error } = await supabase
    .from('crm_lead_view')
    .select('*')
    .eq('lead_id', leadId)
    .single()

  if (error || !lead) {
    return (
      <main className="min-h-screen bg-[#f5f7fb] p-8 text-slate-900">
        <h1 className="text-2xl font-semibold text-red-600">
          Lead Not Found
        </h1>
      </main>
    )
  }

  const canViewLead =
    appUser?.role === 'admin' ||
    (appUser?.role === 'sales' && lead.owner === appUser.full_name) ||
    (appUser?.role === 'intern' &&
      ['imported_raw', 'reviewing', 'qualified'].includes(
        lead.qualification_status || ''
      ))

  if (!canViewLead) {
    return (
      <main className="min-h-screen bg-[#f5f7fb] p-8 text-slate-900">
        <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-red-600">
            Access Denied
          </h1>

          <p className="mt-3 text-sm text-slate-600">
            You do not have permission to view this lead.
          </p>

          <a
            href="/inside/crm/leads"
            className="mt-5 inline-flex rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white"
          >
            Back to Leads
          </a>
        </div>
      </main>
    )
  }

  const { data: contacts } = await supabase
    .from('crm_contacts')
    .select('*')
    .eq('company_id', lead.company_id)
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: false })

  const { data: activities } = await supabase
    .from('crm_lead_activities')
    .select('*')
    .eq('lead_id', Number(leadId))
    .order('created_at', { ascending: false })
    .limit(20)

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="mx-auto max-w-[1600px] px-6 py-8">

<section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
  <div className="flex items-start justify-between gap-6">
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-blue-600">
        AXISWEAVE OS
      </p>

      {lead.logo_url ? (
        <img
          src={lead.logo_url}
          alt=""
          referrerPolicy="no-referrer"
          className="mt-4 max-h-[38px] max-w-[220px] object-contain"
        />
      ) : null}

<div className="mt-2 flex items-center gap-3">
  <h1 className="text-3xl font-semibold tracking-tight">
    {lead.company_name}
  </h1>

  <Link
    href={`/inside/crm/companies/${lead.company_id}`}
    className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
  >
    View Company Profile
  </Link>
</div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
          {lead.event_name}
        </span>

        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          {lead.company_country || 'Unknown Country'}
        </span>

        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
          Booth {lead.booth_number || '-'}
        </span>
      </div>
    </div>

    <div className="text-right">
      <p className="text-xs text-slate-500">Lead ID</p>
      <p className="mt-1 text-lg font-semibold">#{lead.lead_id}</p>
    </div>
  </div>
</section>
        

        <section className="grid grid-cols-1 gap-6 2xl:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            <Card title="Company Intelligence">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Info label="Company" value={lead.company_name} />
                <Info label="Website" value={lead.website} />
                <Info label="Country" value={lead.company_country} />
                <Info label="Lead Score" value={lead.lead_score} highlight />
                <Info
                  label="Qualification Status"
                  value={lead.qualification_status}
                />
                <Info label="Lead Stage" value={lead.lead_stage} />
                <Info label="Interest Status" value={lead.interest_status} />
                <Info label="Lead Status" value={lead.lead_status} />
                <Info label="Closed Reason" value={lead.closed_reason} />
                <Info label="Priority" value={lead.lead_tier} />
                <Info label="Owner" value={lead.owner} />
                <Info
                  label="Next Follow-up"
                  value={lead.next_followup_date}
                />
                <Info
                  label="Follow-up Status"
                  value={lead.followup_status}
                />
              </div>
            </Card>

            <Card title="Event Intelligence">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Info label="Event" value={lead.event_name} />
                <Info label="Venue" value={lead.venue_name} />
                <Info label="Hall" value={lead.hall} />
                <Info label="Booth" value={lead.booth_number} />
                <Info label="Start Date" value={lead.start_date} />
                <Info label="Organizer" value={lead.organizer_name} />
              </div>
            </Card>

            <Card title="Contacts">
              <div className="space-y-4">
                {contacts && contacts.length > 0 ? (
                  contacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium">
                            {contact.contact_name}
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            {contact.job_title || '-'}
                          </p>

                          <p className="mt-2 text-sm text-slate-600">
                            {contact.email ||
                              contact.phone ||
                              contact.linkedin_url ||
                              ''}
                          </p>
                        </div>

                        {contact.is_primary ? (
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                            Primary
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    No contacts yet
                  </div>
                )}

                <form
                  action={addContact}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <input type="hidden" name="lead_id" value={lead.lead_id} />

                  <input
                    type="hidden"
                    name="company_id"
                    value={lead.company_id}
                  />

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <input
                      name="contact_name"
                      placeholder="Contact name"
                      className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
                      required
                    />

                    <input
                      name="job_title"
                      placeholder="Job title"
                      className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
                    />

                    <input
                      name="email"
                      placeholder="Email"
                      className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
                    />

                    <input
                      name="phone"
                      placeholder="Phone"
                      className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
                    />

                    <input
                      name="linkedin_url"
                      placeholder="LinkedIn URL"
                      className="rounded-xl border border-slate-300 px-4 py-3 text-sm md:col-span-2"
                    />

                    <textarea
                      name="notes"
                      placeholder="Contact notes"
                      className="min-h-[90px] rounded-xl border border-slate-300 px-4 py-3 text-sm md:col-span-2"
                    />
                  </div>

                  <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                    <input type="checkbox" name="is_primary" />
                    Set as primary contact
                  </label>

                  <button
                    type="submit"
                    className="mt-4 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Add Contact
                  </button>
                </form>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <form
              action={updateLead}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <input type="hidden" name="lead_id" value={lead.lead_id} />

              <h2 className="text-lg font-semibold">Sales Workspace</h2>

              <div className="mt-5 space-y-5">
                <Field
                  label="Qualification Status"
                  help="判断这条 lead 是否值得进入销售流程。imported_raw=刚导入未判断；reviewing=正在审核；qualified=值得跟进；rejected=不适合作为客户；duplicate=重复；partner=合作方/媒体/协会/政府等非销售客户。"
                >
                  <select
                    name="qualification_status"
                    defaultValue={lead.qualification_status || 'imported_raw'}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  >
                    <option value="imported_raw">imported_raw</option>
                    <option value="reviewing">reviewing</option>
                    <option value="qualified">qualified</option>
                    <option value="rejected">rejected</option>
                    <option value="duplicate">duplicate</option>
                    <option value="partner">partner</option>
                  </select>
                </Field>

                <Field
                  label="Lead Stage"
                  help="记录销售推进阶段。not_contacted=未联系；contacted=已首次触达；meeting=已沟通或约会；proposal=已进入方案/报价；negotiation=价格或合同谈判；won=成交；lost=丢单。"
                >
                  <select
                    name="lead_stage"
                    defaultValue={lead.lead_stage || 'not_contacted'}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  >
                    <option value="raw">raw</option>
                    <option value="not_contacted">not_contacted</option>
                    <option value="contacted">contacted</option>
                    <option value="meeting">meeting</option>
                    <option value="proposal">proposal</option>
                    <option value="negotiation">negotiation</option>
                    <option value="won">won</option>
                    <option value="lost">lost</option>
                  </select>
                </Field>

                <Field
                  label="Interest Status"
                  help="记录客户反馈热度。unknown=未知；no_response=已联系但未回复；interested=有兴趣；evaluating=正在评估；urgent=近期有明确需求；not_interested=明确无兴趣。"
                >
                  <select
                    name="interest_status"
                    defaultValue={lead.interest_status || 'unknown'}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  >
                    <option value="unknown">unknown</option>
                    <option value="no_response">no_response</option>
                    <option value="interested">interested</option>
                    <option value="evaluating">evaluating</option>
                    <option value="urgent">urgent</option>
                    <option value="not_interested">not_interested</option>
                  </select>
                </Field>

                <Field
                  label="Closed Reason"
                  help="当 Lead Stage 为 lost 时必选。用于结构化记录丢单或关闭原因。"
                >
                  <select
                    name="closed_reason"
                    defaultValue={lead.closed_reason || ''}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  >
                    <option value="">Select closed reason...</option>
                    <option value="lost_to_competitor">
                      lost_to_competitor
                    </option>
                    <option value="no_budget">no_budget</option>
                    <option value="wrong_region">wrong_region</option>
                    <option value="not_target_customer">
                      not_target_customer
                    </option>
                    <option value="duplicate">duplicate</option>
                    <option value="partner_not_client">
                      partner_not_client
                    </option>
                    <option value="no_response_long_term">
                      no_response_long_term
                    </option>
                    <option value="other">other</option>
                  </select>
                </Field>

                <Field label="Closed Reason Note">
                  <textarea
                    name="closed_reason_note"
                    defaultValue={lead.closed_reason_note || ''}
                    placeholder="Optional notes for why this lead was closed..."
                    className="mt-2 min-h-[90px] w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </Field>

                <Field
                  label="Priority"
                  help="人工判断的跟进优先级。A1=最高优先级；A=重点客户；B=普通优先级；B1=低优先级观察；C=暂不重点跟进。"
                >
                  <select
                    name="lead_tier"
                    defaultValue={lead.lead_tier || 'B1'}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  >
                    <option value="A1">A1</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="B1">B1</option>
                    <option value="C">C</option>
                  </select>
                </Field>

                <Field label="Owner">
                  <input
                    name="owner"
                    defaultValue={lead.owner || ''}
                    placeholder="Owner name..."
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  />
                </Field>

                <Field label="Next Follow-up Date">
                  <input
                    type="date"
                    name="next_followup_date"
                    defaultValue={lead.next_followup_date || ''}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  />
                </Field>

                <Field
                  label="Follow-up Status"
                  help="当前跟进任务状态。pending=待安排；scheduled=已安排；done=已完成；overdue=已逾期。"
                >
                  <select
                    name="followup_status"
                    defaultValue={lead.followup_status || 'pending'}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  >
                    <option value="pending">pending</option>
                    <option value="scheduled">scheduled</option>
                    <option value="done">done</option>
                    <option value="overdue">overdue</option>
                  </select>
                </Field>

                <Field label="Next Action">
                  <textarea
                    name="next_action"
                    className="mt-2 min-h-[110px] w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                    defaultValue={lead.next_action || ''}
                  />
                </Field>

                <Field label="Internal Notes">
                  <textarea
                    name="notes"
                    className="mt-2 min-h-[160px] w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                    defaultValue={lead.notes || ''}
                  />
                </Field>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  Save Changes
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Manual Log Activity</h2>

              <form action={addActivity} className="mt-5 space-y-4">
                <input type="hidden" name="lead_id" value={lead.lead_id} />

                <Field label="Activity Type">
                  <select
                    name="activity_type"
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                  >
                    <option value="note_added">note_added</option>
                    <option value="email_sent">email_sent</option>
                    <option value="meeting_created">meeting_created</option>
                    <option value="proposal_sent">proposal_sent</option>
                    <option value="followup_done">followup_done</option>
                    <option value="status_changed">status_changed</option>
                  </select>
                </Field>

                <Field label="Title">
                  <input
                    name="activity_title"
                    placeholder="Activity title..."
                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </Field>

                <Field label="Description">
                  <textarea
                    name="activity_body"
                    placeholder="What happened?"
                    className="mt-2 min-h-[120px] w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </Field>

                <Field label="Actor">
                  <input
                    name="actor"
                    defaultValue={lead.owner || 'Aria'}
                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </Field>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Log Activity
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Activity Timeline</h2>

              <div className="mt-5 space-y-3">
                {activities?.length ? (
                  activities.map((activity) => {
                    const activityStyle = getActivityStyle(
                      activity.activity_type
                    )

                    return (
                      <div
                        key={activity.id}
                        className={`rounded-xl border p-4 ${activityStyle.border}`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2">
                            <span>{activityStyle.icon}</span>

                            <p className="font-medium text-slate-900">
                              {activity.activity_title || activityStyle.label}
                            </p>

                            <span
                              className={`rounded-full px-2 py-1 text-[11px] ${activityStyle.badge}`}
                            >
                              {activityStyle.label}
                            </span>
                          </div>

                          <span className="text-xs text-slate-400">
                            {activity.created_at
                              ? new Date(activity.created_at).toLocaleString()
                              : ''}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-slate-600">
                          {activity.activity_body || '-'}
                        </p>

                        <p className="mt-2 text-xs text-slate-400">
                          Actor: {activity.actor || '-'}
                        </p>
                      </div>
                    )
                  })
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    No activity yet
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

function Card({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-5 text-lg font-semibold">{title}</h2>
      {children}
    </div>
  )
}

function Info({
  label,
  value,
  highlight = false,
}: {
  label: string
  value: unknown
  highlight?: boolean
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p
        className={`mt-1 ${
          highlight ? 'font-semibold text-emerald-600' : ''
        }`}
      >
        {value ? String(value) : '-'}
      </p>
    </div>
  )
}

function Field({
  label,
  help,
  children,
}: {
  label: string
  help?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <p className="text-xs uppercase tracking-wide text-slate-500">
          {label}
        </p>

        {help ? (
          <details className="group relative">
            <summary className="flex h-4 w-4 cursor-pointer list-none items-center justify-center rounded-full border border-slate-300 text-[10px] text-slate-400 hover:border-slate-400 hover:text-slate-600 group-open:bg-slate-50 group-open:text-slate-700">
              i
            </summary>

            <div className="absolute left-6 top-1/2 z-30 w-72 -translate-y-1/2 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-600 shadow-xl group-open:block">
              {help}
            </div>
          </details>
        ) : null}
      </div>

      {children}
    </div>
  )
}

function getActivityStyle(type: string) {
  const styles: Record<
    string,
    {
      label: string
      badge: string
      border: string
      icon: string
    }
  > = {
    contact_added: {
      label: 'Contact Added',
      badge: 'bg-blue-50 text-blue-700',
      border: 'border-blue-200',
      icon: '👤',
    },
    lead_updated: {
      label: 'Lead Updated',
      badge: 'bg-slate-100 text-slate-700',
      border: 'border-slate-200',
      icon: '✏️',
    },
    email_sent: {
      label: 'Email Sent',
      badge: 'bg-cyan-50 text-cyan-700',
      border: 'border-cyan-200',
      icon: '✉️',
    },
    meeting_created: {
      label: 'Meeting Created',
      badge: 'bg-violet-50 text-violet-700',
      border: 'border-violet-200',
      icon: '📅',
    },
    proposal_sent: {
      label: 'Proposal Sent',
      badge: 'bg-amber-50 text-amber-700',
      border: 'border-amber-200',
      icon: '📄',
    },
    followup_done: {
      label: 'Follow-up Done',
      badge: 'bg-emerald-50 text-emerald-700',
      border: 'border-emerald-200',
      icon: '✅',
    },
    note_added: {
      label: 'Note Added',
      badge: 'bg-indigo-50 text-indigo-700',
      border: 'border-indigo-200',
      icon: '📝',
    },
    status_changed: {
      label: 'Status Changed',
      badge: 'bg-fuchsia-50 text-fuchsia-700',
      border: 'border-fuchsia-200',
      icon: '🔁',
    },
  }

  return (
    styles[type] || {
      label: type || 'Activity',
      badge: 'bg-slate-100 text-slate-700',
      border: 'border-slate-200',
      icon: '•',
    }
  )
}