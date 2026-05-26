import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

type PageProps = {
  params: Promise<{ companyId: string }>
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

function formatText(value?: string | null) {
  if (!value) return '—'
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export default async function CompanyDetailPage({ params }: PageProps) {
  const { companyId } = await params
  const supabase = await createClient()

  const { data: company, error } = await supabase
    .from('crm_companies')
    .select(
      `
      *,
      contacts:crm_contacts!crm_contacts_company_id_fkey(*),
      leads:crm_leads(*)
    `
    )
    .eq('id', companyId)
    .single()

  if (error || !company) {
    notFound()
  }

  const contacts = company.contacts || []
  const leads = company.leads || []

  return (
    <main className="min-h-screen bg-white px-6 py-8 text-slate-900">
      {/* 返回按钮 */}
      <Link
        href="/inside/crm/companies"
        className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
      >
        ← Back to Companies
      </Link>

      {/* SECTION 1: HEADER AREA - 客户身份层 */}
      <section className="mt-6 rounded-3xl border border-slate-200 bg-slate-50/50 p-6 shadow-sm">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          
          {/* items-start 防止图片在垂直方向被强行拉伸 */}
          <div className="flex gap-6 items-start">
            
            {/* 彻底洗白：不再强制包裹 w-20/w-32 的白色圆角胶囊盒子，背景透明，让图片自由舒展 */}
            <div className="flex h-12 shrink-0 items-center justify-start">
              {company.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={company.logo_url}
                  alt={`${company.company_name} logo`}
                  className="h-10 w-auto object-contain filter grayscale"
                />
              ) : (
                /* 当无 Logo 时降级展现的优雅正方形字符块 */
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
                  <span className="text-sm font-bold text-slate-400">
                    {company.company_name?.slice(0, 2).toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            {/* 右侧公司基本名字情报 */}
            <div className="space-y-0.5">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
                Company Account
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                {company.company_name}
              </h1>

              <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-500">
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-slate-900 font-medium transition-colors"
                  >
                    {getHostname(company.website)}
                  </a>
                )}

                {company.linkedin_url && (
                  <a
                    href={company.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-slate-900 font-medium transition-colors"
                  >
                    LinkedIn
                  </a>
                )}

                <span>
                  📍 {[company.city, company.country].filter(Boolean).join(', ') ||
                    'Location unknown'}
                </span>
              </div>
            </div>
          </div>

          {/* 分级与优先级卡片 */}
          <div className="grid grid-cols-2 gap-3 text-sm min-w-[200px]">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tier
              </div>
              <div className="mt-1 font-bold text-slate-800">
                {company.account_tier || '—'}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Priority
              </div>
              <div className="mt-1 font-bold text-slate-800">
                {company.lead_priority || '—'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: METADATA & SYSTEM FLOWS - 业务主体分栏 */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* 左侧栏：Overview / 基础情报 */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-5">
            Overview
          </h2>

          <div className="space-y-4 text-sm text-slate-600">
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Country
              </div>
              <div className="mt-1 font-medium text-slate-800">{company.country || '—'}</div>
            </div>

            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                City
              </div>
              <div className="mt-1 font-medium text-slate-800">{company.city || '—'}</div>
            </div>

            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Address
              </div>
              <div className="mt-1 text-slate-700 leading-relaxed">
                {company.address_raw || '—'}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Notes / Intelligence
              </div>
              <div className="mt-1 text-slate-700 leading-relaxed whitespace-pre-wrap">
                {company.notes || 'No internal notes yet.'}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-1.5 text-xs text-slate-400 font-medium">
              <div>Updated: {formatDate(company.updated_at)}</div>
              <div>Last Activity: {formatDate(company.last_activity_at)}</div>
              <div>Next Follow-up: {formatDate(company.next_follow_up_at)}</div>
            </div>
          </div>
        </section>

        {/* 右侧栏：子表卡片组合 */}
        <section className="space-y-6 lg:col-span-2">
          
          {/* TAB 1: Contacts (联系人控制层) */}
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Contacts System
              </h2>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {contacts.length} records
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {contacts.length > 0 ? (
                contacts.map((contact: any) => (
                  <div key={contact.id} className="px-6 py-4 hover:bg-slate-50/40 transition">
                    <div className="font-semibold text-slate-900">
                      {contact.contact_name || 'Unnamed Contact'}
                    </div>
                    <div className="mt-0.5 text-sm font-medium text-slate-500">
                      {contact.job_title || 'Position N/A'}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs font-medium text-slate-400">
                      {contact.email && <span className="text-slate-500">{contact.email}</span>}
                      {contact.phone && <span>{contact.phone}</span>}
                      {contact.linkedin_url && (
                        <a
                          href={contact.linkedin_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-500 hover:text-slate-900 transition-colors"
                        >
                          LinkedIn
                        </a>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-6 py-8 text-center text-sm text-slate-400">
                  No structural contacts linked yet.
                </div>
              )}
            </div>
          </div>

          {/* TAB 2: Leads (销售商机转化层) */}
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Pipeline Opportunities
              </h2>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {leads.length} records
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {leads.length > 0 ? (
                leads.map((lead: any) => (
                  <div key={lead.id} className="px-6 py-4 hover:bg-slate-50/40 transition">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {lead.event_name
                            ? `${lead.event_name} ${lead.event_year || ''}`
                            : 'Untitled Lead'}
                        </div>
                        <div className="mt-0.5 text-sm text-slate-500">
                          {lead.hall || 'Hall N/A'}
                          {lead.booth_number ? ` · Booth ${lead.booth_number}` : ''}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-sm font-bold text-slate-900">
                          {formatText(lead.lead_stage || lead.lead_status)}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-slate-400">
                          {lead.estimated_budget_range || 'Budget N/A'}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-slate-400">
                      <span>Priority: <span className="text-slate-600 font-semibold">{lead.priority_level || '—'}</span></span>
                      <span>Score: <span className="text-slate-600 font-semibold">{lead.ai_lead_score ?? lead.lead_score ?? '—'}</span></span>
                      <span>
                        Next follow-up: {formatDate(lead.next_followup_date)}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-6 py-8 text-center text-sm text-slate-400">
                  No leads linked yet.
                </div>
              )}
            </div>
          </div>

          {/* TAB 3: Projects (未激活的未来 ERP 占位符) */}
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-8 text-center text-sm text-slate-400 font-medium">
            Projects module not connected yet. Create crm_projects later to
            track trade shows, events, showrooms, conferences and activations.
          </div>
        </section>
      </div>
    </main>
  )
}