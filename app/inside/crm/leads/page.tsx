import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{
    search?: string
    event?: string
    country?: string
    page?: string
  }>
}

export default async function LeadsPage({ searchParams }: PageProps) {
  const params = await searchParams

    const authSupabase = await createClient()

  const {
    data: { user },
  } = await authSupabase.auth.getUser()

  const { data: appUser } = await authSupabase
    .from('app_users')
    .select('full_name, role')
    .eq('id', user?.id)
    .single()

  const search = params.search || ''
  const event = params.event || ''
  const country = params.country || ''
  const page = Math.max(1, Number(params.page || 1))
const pageSize = 100
const from = (page - 1) * pageSize
const to = from + pageSize - 1

  const { data: eventRows } = await supabase
    .from('crm_lead_view')
    .select('event_name')
    .not('event_name', 'is', null)

  const { data: countryRows } = await supabase
    .from('crm_lead_view')
    .select('company_country')
    .not('company_country', 'is', null)

  const events = Array.from(
    new Set(eventRows?.map((row) => row.event_name).filter(Boolean)),
  ).sort()

  const countries = Array.from(
    new Set(countryRows?.map((row) => row.company_country).filter(Boolean)),
  ).sort()

  let query = supabase
  .from('crm_lead_view')
  .select(
    `
      lead_id,
      company_name,
      website,
      event_name,
      venue_name,
      company_country,
      booth_number,
      contact_count,
      lead_score,
      lead_tier,
      lead_status,
      priority_level
    `,
    { count: 'exact' },
  )
  .order('lead_score', { ascending: false })

  if (search) {
    query = query.ilike('company_name', `%${search}%`)
  }

  if (event) {
    query = query.eq('event_name', event)
  }

  if (country) {
    query = query.eq('company_country', country)
  }

    if (appUser?.role === 'sales') {
    query = query.eq('owner', appUser.full_name)
  }

  if (appUser?.role === 'intern') {
    query = query.in('lead_stage', ['raw', 'qualified'])
  }

  const { data: leads, error, count } = await query.range(from, to)

const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize))

const buildPageHref = (targetPage: number) => {
  const queryParams = new URLSearchParams()

  if (search) queryParams.set('search', search)
  if (event) queryParams.set('event', event)
  if (country) queryParams.set('country', country)

  queryParams.set('page', String(targetPage))

  return `/inside/crm/leads?${queryParams.toString()}`
}

  if (error) {
    return (
      <div className="min-h-screen bg-[#f5f7fb] p-8 text-slate-900">
        <h1 className="text-2xl font-semibold">Supabase Error</h1>
        <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {JSON.stringify(error, null, 2)}
        </pre>
      </div>
    )
  }

  const totalLeads = leads?.length ?? 0
  const contactsCount =
    leads?.reduce((sum, lead) => sum + Number(lead.contact_count ?? 0), 0) ?? 0
  const eventCount = new Set(leads?.map((lead) => lead.event_name)).size
  const countryCount = new Set(
    leads?.map((lead) => lead.company_country).filter(Boolean),
  ).size

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="mx-auto max-w-[1600px] px-6 py-6">
        <header className="mb-6 flex items-start justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-blue-600">
              AXISWEAVE OS
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              CRM Leads
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Global exhibition leads from event schedules and exhibitor data.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-right shadow-sm">
            <p className="text-xs text-slate-500">Data source</p>
            <p className="text-sm font-medium text-blue-700">crm_lead_view</p>
          </div>
        </header>

        <section className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Loaded Leads
            </p>
            <p className="mt-3 text-3xl font-semibold">{totalLeads}</p>
            <p className="mt-1 text-xs text-slate-500">Current result</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Contacts
            </p>
            <p className="mt-3 text-3xl font-semibold">{contactsCount}</p>
            <p className="mt-1 text-xs text-slate-500">
              Known contacts in result
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Events
            </p>
            <p className="mt-3 text-3xl font-semibold">{eventCount}</p>
            <p className="mt-1 text-xs text-slate-500">Current result</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Countries
            </p>
            <p className="mt-3 text-3xl font-semibold">{countryCount}</p>
            <p className="mt-1 text-xs text-slate-500">Current result</p>
          </div>
        </section>

          <form className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            name="search"
            defaultValue={search}
            placeholder="Search company name..."
            style={{ flex: '0.8 1 220px' }}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />

          <select
            name="event"
            defaultValue={event}
            className="w-[360px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All Events</option>
            {events.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            name="country"
            defaultValue={country}
            className="min-w-[360px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All Countries</option>
            {countries.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
            >
              Apply
            </button>

            <Link
              href="/inside/crm/leads"
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset
            </Link>
          </div>
        </form>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Lead Intelligence Table
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Showing top 100 matching leads ordered by lead score.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-sm">
              <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 text-left">Company</th>
                  <th className="px-5 py-3 text-left">Event</th>
                  <th className="px-5 py-3 text-left">Venue</th>
                  <th className="px-5 py-3 text-left">Country</th>
                  <th className="px-5 py-3 text-left">Booth</th>
                  <th className="px-5 py-3 text-left">Contacts</th>
                  <th className="px-5 py-3 text-left">Score</th>
                  <th className="px-5 py-3 text-left">Tier</th>
                  <th className="px-5 py-3 text-left">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {leads?.map((lead) => (
                  <tr key={lead.lead_id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link
                        href={`/inside/crm/leads/${lead.lead_id}`}
                        className="font-medium text-slate-900 transition hover:text-blue-600 hover:underline"
                      >
                        {lead.company_name || '-'}
                      </Link>

                      {lead.website ? (
                        <div className="mt-1 truncate text-xs text-slate-500">
                          {lead.website}
                        </div>
                      ) : null}
                    </td>

                    <td className="px-5 py-3 text-slate-700">
                      {lead.event_name || '-'}
                    </td>

                    <td className="px-5 py-3 text-slate-700">
                      {lead.venue_name || '-'}
                    </td>

                    <td className="px-5 py-3 text-slate-700">
                      {lead.company_country || '-'}
                    </td>

                    <td className="px-5 py-3 text-slate-700">
                      {lead.booth_number || '-'}
                    </td>

                    <td className="px-5 py-3">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        {lead.contact_count ?? 0}
                      </span>
                    </td>

                    <td className="px-5 py-3">
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                        {lead.lead_score ?? '-'}
                      </span>
                    </td>

                    <td className="px-5 py-3 text-slate-700">
                      {lead.lead_tier || '-'}
                    </td>

                    <td className="px-5 py-3">
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700">
                        {lead.lead_status || lead.priority_level || '-'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
               <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 px-5 py-4 text-sm">
  <p className="text-slate-500">
    Page {page} of {totalPages} · Total {count ?? 0} leads
  </p>

  <div className="flex flex-wrap items-center gap-3">
    <form action="/inside/crm/leads" className="flex items-center gap-2">
      <input type="hidden" name="search" value={search} />
      <input type="hidden" name="event" value={event} />
      <input type="hidden" name="country" value={country} />

      <span className="text-slate-500">Go to</span>

      <input
        type="number"
        name="page"
        min="1"
        max={totalPages}
        defaultValue={page}
        className="w-[90px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
      />

      <button
        type="submit"
        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
      >
        Go
      </button>
    </form>

    <Link
      href={buildPageHref(Math.max(1, page - 1))}
      className={`rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-700 hover:bg-slate-50 ${
        page <= 1 ? 'pointer-events-none opacity-40' : ''
      }`}
    >
      Previous
    </Link>

    <Link
      href={buildPageHref(Math.min(totalPages, page + 1))}
      className={`rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-700 hover:bg-slate-50 ${
        page >= totalPages ? 'pointer-events-none opacity-40' : ''
      }`}
    >
      Next
    </Link>
  </div>
</div>     
        </section>
      </div>
    </main>
  )
}