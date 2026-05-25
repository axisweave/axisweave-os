import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export default async function CrmDashboardPage() {
  const { count: leadCount } = await supabase
    .from('crm_leads')
    .select('*', { count: 'exact', head: true })

  const { count: contactCount } = await supabase
    .from('crm_contacts')
    .select('*', { count: 'exact', head: true })

  const { data: recentContacts } = await supabase
    .from('crm_contacts')
    .select(`
      id,
      contact_name,
      email,
      created_at,
      company:crm_companies (
        company_name
      )
    `)
    .order('created_at', { ascending: false })
    .limit(8)

  const { data: stageRows } = await supabase
    .from('crm_leads')
    .select('lead_stage')

  const stageCounts =
    stageRows?.reduce<Record<string, number>>((acc, row) => {
      const stage = row.lead_stage || 'unknown'

      acc[stage] = (acc[stage] || 0) + 1

      return acc
    }, {}) || {}
  const today = new Date().toISOString().split('T')[0]
  const { data: todayFollowups } = await supabase
    .from('crm_lead_view')
    .select(`
      lead_id,
      company_name,
      owner,
      next_followup_date,
      followup_status
    `)
    .not('next_followup_date', 'is', null)
    .eq('next_followup_date', today)
    .neq('followup_status', 'done')
    .order('next_followup_date', { ascending: true })
    .limit(8)

  const { data: upcomingFollowups } = await supabase
    .from('crm_lead_view')
    .select(`
      lead_id,
      company_name,
      owner,
      next_followup_date,
      followup_status
    `)
    .not('next_followup_date', 'is', null)
    .gte('next_followup_date', today)
    .neq('followup_status', 'done')
    .order('next_followup_date', { ascending: true })
    .limit(8)

  const { data: overdueFollowups } = await supabase
    .from('crm_lead_view')
    .select(`
      lead_id,
      company_name,
      owner,
      next_followup_date,
      followup_status
    `)
    .not('next_followup_date', 'is', null)
    .lt('next_followup_date', today)
    .neq('followup_status', 'done')
    .order('next_followup_date', { ascending: true })
    .limit(8)

  const { data: topEvents } = await supabase
    .from('crm_lead_view')
    .select('event_name')
    .limit(2000)

  const eventCounts =
    topEvents?.reduce<Record<string, number>>((acc, row) => {
      const name = row.event_name || 'Unknown'

      acc[name] = (acc[name] || 0) + 1

      return acc
    }, {}) || {}

  const sortedEvents = Object.entries(eventCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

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
            title="Total Leads"
            value={leadCount || 0}
            note="CRM lead records"
          />

          <DashboardCard
            title="Total Contacts"
            value={contactCount || 0}
            note="Known contact records"
          />

          <DashboardCard
            title="Primary Events"
            value={sortedEvents.length}
            note="CES / MWC / IFA"
          />

          <DashboardCard
            title="Lead Stages"
            value={Object.keys(stageCounts).length}
            note="Pipeline stages"
          />
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    Lead Stage Distribution
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Current CRM pipeline stages
                  </p>
                </div>
              </div>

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
                            (count / (leadCount || 1)) * 100 * 6,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    Top Events
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Most active exhibition sources
                  </p>
                </div>
              </div>

              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        Event
                      </th>

                      <th className="px-4 py-3 text-left">
                        Leads
                      </th>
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
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    Recent Contacts
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Latest added contact records
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {recentContacts?.map((contact) => (
                  <div
                    key={contact.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <p className="font-medium text-slate-900">
                      {contact.contact_name || '-'}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {contact.company?.[0]?.company_name || '-'}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                      {contact.email || '-'}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-lg font-semibold text-blue-700">
                  Today&apos;s Follow-ups
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Leads scheduled for today
                </p>
              </div>

              <div className="mt-5 space-y-3">
                {todayFollowups?.length ? (
                  todayFollowups.map((lead) => (
                    <Link
                      key={lead.lead_id}
                      href={`/inside/crm/leads/${lead.lead_id}`}
                      className="block rounded-xl border border-blue-200 p-4 transition hover:bg-blue-50"
                    >
                      <p className="font-medium text-slate-900">
                        {lead.company_name || '-'}
                      </p>

                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-slate-500">
                          {lead.owner || '-'}
                        </span>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                          {lead.next_followup_date || '-'}
                        </span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    No follow-ups today
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-lg font-semibold">Upcoming Follow-ups</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Scheduled sales follow-ups
                </p>
              </div>

              <div className="mt-5 space-y-3">
                {upcomingFollowups?.length ? (
                  upcomingFollowups.map((lead) => (
                    <Link
                      key={lead.lead_id}
                      href={`/inside/crm/leads/${lead.lead_id}`}
                      className="block rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50"
                    >
                      <p className="font-medium text-slate-900">
                        {lead.company_name || '-'}
                      </p>

                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-slate-500">
                          {lead.owner || '-'}
                        </span>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                          {lead.next_followup_date || '-'}
                        </span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    No scheduled follow-ups
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-lg font-semibold text-red-600">
                  Overdue Follow-ups
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Leads requiring immediate attention
                </p>
              </div>

              <div className="mt-5 space-y-3">
                {overdueFollowups?.length ? (
                  overdueFollowups.map((lead) => (
                    <Link
                      key={lead.lead_id}
                      href={`/inside/crm/leads/${lead.lead_id}`}
                      className="block rounded-xl border border-red-200 p-4 transition hover:bg-red-50"
                    >
                      <p className="font-medium text-slate-900">
                        {lead.company_name || '-'}
                      </p>

                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-slate-500">
                          {lead.owner || '-'}
                        </span>

                        <span className="rounded-full bg-red-50 px-3 py-1 text-xs text-red-700">
                          {lead.next_followup_date || '-'}
                        </span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    No overdue follow-ups
                  </div>
                )}
              </div>
            </div>

                Quick Navigation
              </h2>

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

      <p className="mt-3 text-3xl font-semibold">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {note}
      </p>
    </div>
  )
}