import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{
    search?: string
event?: string
country?: string
qualification?: string
stage?: string
tier?: string
owner?: string
booth?: string
page?: string
  }>
}

export default async function LeadsPage({ searchParams }: PageProps) {
  const params = await searchParams

    const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: appUser } = await supabase
    .from('app_users')
    .select('full_name, role')
    .eq('id', user?.id)
    .single()

  const search = params.search || ''
  const event = params.event || ''
const rawCountry = params.country || ''

const COUNTRY_VALUE_ALIASES: Record<string, string> = {
  China: "CHINA, PEOPLE'S REPUBLIC OF",
  'United States': 'UNITED STATES',
  'South Korea': 'KOREA, REPUBLIC OF',
  'United Kingdom': 'UNITED KINGDOM',
  'Hong Kong': 'HONG KONG, SAR CHINA',
  Taiwan: 'TAIWAN, PROVINCE OF CHINA',
}

const country = COUNTRY_VALUE_ALIASES[rawCountry] || rawCountry
  const qualification = params.qualification || ''
const stage = params.stage || ''
const tier = params.tier || ''
const owner = params.owner || ''
const booth = params.booth || ''
  const page = Math.max(1, Number(params.page || 1))
const pageSize = 100
const from = (page - 1) * pageSize
const to = from + pageSize - 1

const { data: eventRows } = await supabase
  .from('crm_event_lead_summary')
  .select('event_name')
  .not('event_name', 'is', null)
  .order('event_name')

const { data: countryRows } = await supabase
  .from('crm_lead_view')
  .select('company_country')
  .not('company_country', 'is', null)
  .range(0, 10000)

  const events = Array.from(
  new Set(
    (eventRows || [])
      .map((row: { event_name: string | null }) => row.event_name)
      .filter((item): item is string => Boolean(item)),
  ),
).sort()

const COUNTRY_LABELS: Record<string, string> = {

  "CHINA, PEOPLE'S REPUBLIC OF": "China",

  "UNITED STATES": "United States",

  "KOREA, REPUBLIC OF": "South Korea",

  "UNITED KINGDOM": "United Kingdom",

  "HONG KONG, SAR CHINA": "Hong Kong",

  "TAIWAN, PROVINCE OF CHINA": "Taiwan",

}

const countries = Array.from(
  new Set(
    (countryRows || [])
      .map((row: { company_country: string | null }) => row.company_country)
      .filter((item): item is string => Boolean(item)),
  ),
).sort()

  let query = supabase
  .from('crm_lead_view')
  .select(
    `
      lead_id,
      company_name,
      website,
      logo_url,
      event_name,
      venue_name,
      company_country,
      booth_number,
      contact_count,
      lead_score,
      lead_tier,
      lead_status,
      lead_stage,
      qualification_status,
      interest_status,
      next_followup_date,
      owner,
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
   if (qualification) {
  query = query.eq('qualification_status', qualification)
}

if (stage) {
  query = query.eq('lead_stage', stage)
}

if (tier) {
  query = query.eq('lead_tier', tier)
}

if (owner) {
  query = query.eq('owner', owner)
}

if (booth) {
  query = query.ilike('booth_number', `%${booth}%`)
}

    if (appUser?.role === 'sales') {
    query = query.eq('owner', appUser.full_name)
  }

  if (appUser?.role === 'intern') {
  query = query.in('qualification_status', [
    'imported_raw',
    'reviewing',
    'qualified',
  ])
}

  const { data: leads, error, count } = await query.range(from, to)

const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize))

const buildPageHref = (targetPage: number) => {
  const queryParams = new URLSearchParams()

  if (search) queryParams.set('search', search)
  if (event) queryParams.set('event', event)
  if (country) queryParams.set('country', country)
    if (qualification) queryParams.set('qualification', qualification)
if (stage) queryParams.set('stage', stage)
if (tier) queryParams.set('tier', tier)
if (owner) queryParams.set('owner', owner)
if (booth) queryParams.set('booth', booth)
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

  const totalLeads = count ?? 0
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
              Contacts on this page
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Events
            </p>
            <p className="mt-3 text-3xl font-semibold">{eventCount}</p>
            <p className="mt-1 text-xs text-slate-500">Events on this page</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Countries on this page
            </p>
            <p className="mt-3 text-3xl font-semibold">{countryCount}</p>
            <p className="mt-1 text-xs text-slate-500">Countries on this page</p>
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
    {COUNTRY_LABELS[item] || item}
  </option>
))}
          </select>
          <input
  name="booth"
  defaultValue={booth}
  placeholder="Search booth..."
  className="w-[180px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
/>

<select
  name="qualification"
  defaultValue={qualification}
  className="w-[220px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
>
  <option value="">All Qualification</option>
  <option value="imported_raw">imported_raw</option>
  <option value="reviewing">reviewing</option>
  <option value="qualified">qualified</option>
  <option value="rejected">rejected</option>
  <option value="duplicate">duplicate</option>
  <option value="partner">partner</option>
</select>

<select
  name="stage"
  defaultValue={stage}
  className="w-[200px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
>
  <option value="">All Stage</option>
  <option value="not_contacted">not_contacted</option>
  <option value="contacted">contacted</option>
  <option value="meeting">meeting</option>
  <option value="proposal">proposal</option>
  <option value="negotiation">negotiation</option>
  <option value="won">won</option>
  <option value="lost">lost</option>
</select>

<select
  name="tier"
  defaultValue={tier}
  className="w-[160px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
>
  <option value="">All Tier</option>
  <option value="A1">A1</option>
  <option value="A">A</option>
  <option value="B">B</option>
  <option value="B1">B1</option>
  <option value="C">C</option>
</select>

<input
  name="owner"
  defaultValue={owner}
  placeholder="Owner..."
  className="w-[180px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
/>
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
                  <th className="px-5 py-3 text-left">Qualification</th>
<th className="px-5 py-3 text-left">Stage</th>
<th className="px-5 py-3 text-left">Interest</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {leads?.map((lead) => (
                  <tr key={lead.lead_id} className="transition hover:bg-slate-50">
<td className="px-5 py-3">
  <div className="flex items-center gap-3">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
      {lead.logo_url ? (
        <img
          src={lead.logo_url}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <span className="text-xs font-semibold text-slate-500">
          {lead.company_name?.charAt(0) || '?'}
        </span>
      )}
    </div>

    <div className="min-w-0">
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
    </div>
  </div>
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
                    <td className="px-5 py-3">
  {lead.qualification_status || '-'}
</td>

<td className="px-5 py-3">
  {lead.lead_stage || '-'}
</td>

<td className="px-5 py-3">
  {lead.interest_status || '-'}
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
      <input type="hidden" name="qualification" value={qualification} />
<input type="hidden" name="stage" value={stage} />
<input type="hidden" name="tier" value={tier} />
<input type="hidden" name="owner" value={owner} />
<input type="hidden" name="booth" value={booth} />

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