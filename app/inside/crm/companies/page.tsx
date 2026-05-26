import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

type Company = {
  id: number
  company_name: string
  logo_url: string | null
  website: string | null
  linkedin_url: string | null
  country: string | null
  city: string | null
  categories: string[] | null
  account_tier: string | null
  lead_priority: string | null
  total_project_count: number | null
  total_lead_count: number | null
  latest_project_name: string | null
  latest_project_type: string | null
  last_activity_at: string | null
  updated_at: string | null
}

function getHostname(url?: string | null) {
  if (!url) return ''
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default async function CompaniesPage() {
  const supabase = await createClient()

  const { data: companies, error } = await supabase
    .from('crm_companies')
    .select(
      `
      id,
      company_name,
      logo_url,
      website,
      linkedin_url,
      country,
      city,
      categories,
      account_tier,
      lead_priority,
      total_project_count,
      total_lead_count,
      latest_project_name,
      latest_project_type,
      last_activity_at,
      updated_at
    `
    )
    .eq('archived', false)
    .order('updated_at', { ascending: false })
    .limit(100)

  if (error) {
    return (
      <main className="min-h-screen bg-white px-6 py-8 text-slate-900">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
          Failed to load companies: {error.message}
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-white px-6 py-8 text-slate-900">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.28em] text-slate-400 font-medium">
            AXISWEAVE CRM
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Companies
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Account-based company layer for global trade shows, brand spaces,
            events, showrooms and long-term project opportunities.
          </p>
        </div>

        <div className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700">
          {companies?.length || 0} companies
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-[2.1fr_1.1fr_1.2fr_1.1fr_0.9fr_0.9fr] border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs uppercase tracking-wider text-slate-500 font-medium">
          <div>Company</div>
          <div>Location</div>
          <div>Industry</div>
          <div>Latest Project</div>
          <div>Pipeline</div>
          <div>Updated</div>
        </div>

        <div className="divide-y divide-slate-100">
          {(companies as Company[] | null)?.map((company) => {
            const categories = Array.isArray(company.categories)
              ? company.categories.slice(0, 3)
              : []

            return (
              <Link
                key={company.id}
                href={`/inside/crm/companies/${company.id}`}
                className="grid grid-cols-[2.1fr_1.1fr_1.2fr_1.1fr_0.9fr_0.9fr] items-center px-5 py-4 transition hover:bg-slate-50/80"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    {company.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={company.logo_url}
                        alt={`${company.company_name} logo`}
                        className="max-h-full max-w-full object-contain filter grayscale"
                      />
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">
                        {company.company_name?.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900">
                      {company.company_name}
                    </div>
                    <div className="mt-1 flex gap-3 text-xs text-slate-400">
                      {company.website && (
                        <span className="hover:text-slate-600">{getHostname(company.website)}</span>
                      )}
                      {company.linkedin_url && <span className="hover:text-slate-600">LinkedIn</span>}
                    </div>
                  </div>
                </div>

                <div className="text-sm text-slate-600">
                  <div className="font-medium text-slate-800">{company.country || '—'}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {company.city || ''}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {categories.length > 0 ? (
                    categories.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {item}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-400">—</span>
                  )}
                </div>

                <div className="text-sm text-slate-600">
                  <div className="font-medium text-slate-800">{company.latest_project_name || '—'}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {company.latest_project_type || ''}
                  </div>
                </div>

                <div className="text-sm text-slate-600">
                  <div className="font-medium text-slate-800">{company.total_lead_count || 0} leads</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {company.total_project_count || 0} projects
                  </div>
                </div>

                <div className="text-sm text-slate-400 font-medium">
                  {formatDate(company.updated_at)}
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </main>
  )
}