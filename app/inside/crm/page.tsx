import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type StageSummaryRow = {
  lead_stage: string | null
  lead_count: number | string | null
}

type EventSummaryRow = {
  event_name: string | null
  lead_count: number | string | null
}

export default async function CrmDashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: appUser } = await supabase
    .from('app_users')
    .select('full_name, role')
    .eq('id', user?.id)
    .single()

  let leadQuery = supabase
    .from('crm_lead_view')
    .select(`
      lead_id,
      company_id,
      company_name,
      event_name,
      lead_stage,
      owner,
      next_followup_date
    `)
    .range(0, 4999)

  if (appUser?.role === 'sales') {
    leadQuery = leadQuery.eq('owner', appUser.full_name)
  }

  if (appUser?.role === 'intern') {
    leadQuery = leadQuery.in('lead_stage', ['raw', 'qualified'])
  }

  const { data: visibleLeads, error: leadError } = await leadQuery

if (leadError) {
  return (
    <main className="min-h-screen bg-[#f5f7fb] p-8 text-slate-900">
      <h1 className="text-2xl font-semibold text-red-600">
        Dashboard Lead Query Error
      </h1>

      <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {JSON.stringify(leadError, null, 2)}
      </pre>
    </main>
  )
}

const { count: leadTotalCount } = await supabase
  .from('crm_lead_view')
  .select('*', { count: 'exact', head: true })

const leads = visibleLeads || []
const leadCount = leadTotalCount || 0

  const companyIds = Array.from(
    new Set(leads.map((lead) => lead.company_id).filter(Boolean)),
  )

  let contactCount = 0
  let recentContacts: any[] = []

  if (appUser?.role === 'admin') {
    const { count } = await supabase
      .from('crm_contacts')
      .select('*', { count: 'exact', head: true })

    contactCount = count || 0

    const { data } = await supabase
      .from('crm_contacts')
      .select(`
        id,
        contact_name,
        email,
        created_at,
        company:crm_companies!crm_contacts_company_id_fkey (
          company_name
        )
      `)
      .order('created_at', { ascending: false })
      .limit(8)

    recentContacts = data || []
  } else if (companyIds.length > 0) {
    const { data } = await supabase
      .from('crm_contacts')
      .select(`
        id,
        contact_name,
        email,
        created_at,
        company_id,
        company:crm_companies!crm_contacts_company_id_fkey (
          company_name
        )
      `)
      .in('company_id', companyIds)
      .order('created_at', { ascending: false })
      .limit(8)

    recentContacts = data || []
    contactCount = recentContacts.length
  }

  

  const today = new Date().toISOString().split('T')[0]

  const todayFollowups = leads
  .filter(
    (lead) =>
      lead.next_followup_date &&
      String(lead.next_followup_date).startsWith(today),
  )
  .slice(0, 8)

const upcomingFollowups = leads
  .filter(
    (lead) =>
      lead.next_followup_date &&
      String(lead.next_followup_date) >= today,
  )
  .sort((a, b) =>
    String(a.next_followup_date).localeCompare(
      String(b.next_followup_date),
    ),
  )
  .slice(0, 8)

const overdueFollowups = leads
  .filter(
    (lead) =>
      lead.next_followup_date &&
      String(lead.next_followup_date) < today,
  )
  .sort((a, b) =>
    String(a.next_followup_date).localeCompare(
      String(b.next_followup_date),
    ),
  )
  .slice(0, 8)

const { data: stageSummary } = await supabase
  .from('crm_lead_stage_summary')
  .select('lead_stage, lead_count')
  .returns<StageSummaryRow[]>()

const { data: eventSummary } = await supabase
  .from('crm_event_lead_summary')
  .select('event_name, lead_count')
  .limit(6)
  .returns<EventSummaryRow[]>()

const stageCounts: Record<string, number> = Object.fromEntries(
  (stageSummary || []).map((row) => [
    row.lead_stage || 'unknown',
    Number(row.lead_count || 0),
  ]),
)

const sortedEvents: [string, number][] = (eventSummary || []).map((row) => [
  row.event_name || 'Unknown',
  Number(row.lead_count || 0),
])


  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="mx-auto max-w-[1600px] px-6 py-6">
        <header className="mb-8 flex items-start justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-blue-600">
              AXISWEAVE OS
            </p>

            <h1 className="mt-2 text-4xl font-semibold tracking-tight">
              CRM Dashboard
            </h1>

            <p className="mt-3 text-sm text-slate-600">
              Exhibition lead intelligence and sales workspace.
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Current user: {appUser?.full_name || user?.email || 'User'} ·{' '}
              {appUser?.role || 'user'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/inside/crm/leads"
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
            >
              Open Leads
            </Link>

            <Link
              href="/inside/crm/contacts"
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Open Contacts
            </Link>
          </div>
        </header>

        <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-4">
          <DashboardCard
            title="Visible Leads"
            value={leadCount}
            note={
              appUser?.role === 'admin'
                ? 'All CRM lead records'
                : 'Permission-filtered leads'
            }
          />

          <DashboardCard
            title="Visible Contacts"
            value={contactCount}
            note="Contacts within permission scope"
          />

          <DashboardCard
            title="Primary Events"
            value={sortedEvents.length}
            note="Visible event sources"
          />

          <DashboardCard
            title="Lead Stages"
            value={Object.keys(stageCounts).length}
            note="Visible pipeline stages"
          />
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">
                Lead Stage Distribution
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Current CRM pipeline stages
              </p>

              <div className="mt-6 space-y-4">
                {Object.entries(stageCounts).map(([stage, count]) => (
                  <div key={stage}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="capitalize text-slate-700">
                        {stage}
                      </span>

                      <span className="font-medium text-slate-900">
                        {count}
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{
                          width: `${Math.min(
                            100,
                            (count / (leadCount || 1)) * 100,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Top Events</h2>

              <p className="mt-1 text-sm text-slate-500">
                Most active exhibition sources
              </p>

              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left">Event</th>
                      <th className="px-4 py-3 text-left">Leads</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200">
                    {sortedEvents.map(([event, count]) => (
                      <tr key={event}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {event}
                        </td>

                        <td className="px-4 py-3 text-slate-700">
                          {count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Recent Contacts</h2>

              <p className="mt-1 text-sm text-slate-500">
                Latest visible contact records
              </p>

              <div className="mt-5 space-y-3">
                {recentContacts.length ? (
                  recentContacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <p className="font-medium text-slate-900">
                        {contact.contact_name || '-'}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        {contact.company?.company_name || '-'}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        {contact.email || '-'}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    No visible contacts
                  </div>
                )}
              </div>
            </div>

            <FollowupCard
              title="Today&apos;s Follow-ups"
              description="Leads scheduled for today"
              leads={todayFollowups}
              border="border-blue-200"
              hover="hover:bg-blue-50"
              badge="bg-blue-50 text-blue-700"
            />

            <FollowupCard
              title="Upcoming Follow-ups"
              description="Scheduled sales follow-ups"
              leads={upcomingFollowups}
              border="border-slate-200"
              hover="hover:bg-slate-50"
              badge="bg-blue-50 text-blue-700"
            />

            <FollowupCard
              title="Overdue Follow-ups"
              description="Leads requiring immediate attention"
              leads={overdueFollowups}
              border="border-red-200"
              hover="hover:bg-red-50"
              badge="bg-red-50 text-red-700"
              titleClassName="text-red-600"
            />

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Quick Navigation</h2>

              <div className="mt-5 grid grid-cols-1 gap-3">
                <Link
                  href="/inside/crm/leads"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Open Lead Database
                </Link>

                <Link
                  href="/inside/crm/contacts"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Open Contacts Database
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

function DashboardCard({
  title,
  value,
  note,
}: {
  title: string
  value: number
  note: string
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
        {title}
      </p>

      <p className="mt-3 text-3xl font-semibold">{value}</p>

      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </div>
  )
}

function FollowupCard({
  title,
  description,
  leads,
  border,
  hover,
  badge,
  titleClassName = '',
}: {
  title: string
  description: string
  leads: any[]
  border: string
  hover: string
  badge: string
  titleClassName?: string
}) {
  return (
    <div className={`rounded-2xl border ${border} bg-white p-6 shadow-sm`}>
      <h2 className={`text-lg font-semibold ${titleClassName}`}>
        {title}
      </h2>

      <p className="mt-1 text-sm text-slate-500">{description}</p>

      <div className="mt-5 space-y-3">
        {leads.length ? (
          leads.map((lead) => (
            <Link
              key={lead.lead_id}
              href={`/inside/crm/leads/${lead.lead_id}`}
              className={`block rounded-xl border ${border} p-4 transition ${hover}`}
            >
              <p className="font-medium text-slate-900">
                {lead.company_name || '-'}
              </p>

              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-slate-500">
                  {lead.owner || '-'}
                </span>

                <span className={`rounded-full px-3 py-1 text-xs ${badge}`}>
                  {lead.next_followup_date || '-'}
                </span>
              </div>
            </Link>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No records
          </div>
        )}
      </div>
    </div>
  )
}