import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{
    search?: string
    primary?: string
  }>
}

export default async function ContactsPage({
  searchParams,
}: PageProps) {
  const params = await searchParams

  const search = params.search || ''
  const primary = params.primary || ''

  const authSupabase = await createClient()

  const {
    data: { user },
  } = await authSupabase.auth.getUser()

  const { data: appUser } = await authSupabase
    .from('app_users')
    .select('full_name, role')
    .eq('id', user?.id)
    .single()

  let visibleLeadQuery = supabase
    .from('crm_lead_view')
    .select('company_id, lead_stage, owner')

  if (appUser?.role === 'sales') {
    visibleLeadQuery = visibleLeadQuery.eq('owner', appUser.full_name)
  }

  if (appUser?.role === 'intern') {
    visibleLeadQuery = visibleLeadQuery.in('lead_stage', ['raw', 'qualified'])
  }

  const { data: visibleLeadRows } = await visibleLeadQuery

  const visibleCompanyIds = Array.from(
    new Set(
      visibleLeadRows
        ?.map((row) => row.company_id)
        .filter(Boolean),
    ),
  )

  let query = supabase
    .from('crm_contacts')
    .select(`
      id,
      contact_name,
      job_title,
      email,
      phone,
      linkedin_url,
      is_primary,
      company_id,
      company:crm_companies (
        id,
        company_name,
        country
      )
    `)
    .order('created_at', { ascending: false })
    .limit(200)

  if (appUser?.role !== 'admin') {
    if (visibleCompanyIds.length === 0) {
      query = query.eq('company_id', -1)
    } else {
      query = query.in('company_id', visibleCompanyIds)
    }
  }

  if (search) {
    query = query.or(`
      contact_name.ilike.%${search}%,
      email.ilike.%${search}%,
      job_title.ilike.%${search}%
    `)
  }

  if (primary === 'true') {
    query = query.eq('is_primary', true)
  }

  const { data: contacts, error } = await query

  if (error) {
    return (
      <main className="min-h-screen bg-[#f5f7fb] p-8 text-slate-900">
        <h1 className="text-2xl font-semibold text-red-600">
          Contacts Error
        </h1>

        <pre className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {JSON.stringify(error, null, 2)}
        </pre>
      </main>
    )
  }

  const totalContacts = contacts?.length ?? 0

  const primaryCount =
    contacts?.filter((c) => c.is_primary).length ?? 0

  const emailCount =
    contacts?.filter((c) => c.email).length ?? 0

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="mx-auto max-w-[1600px] px-6 py-6">
        <header className="mb-6 flex items-start justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-blue-600">
              AXISWEAVE OS
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              CRM Contacts
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              Global contact intelligence database.
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Current user: {appUser?.full_name || user?.email || 'User'} ·{' '}
              {appUser?.role || 'user'}
            </p>
          </div>

          <Link
            href="/inside/crm/leads"
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Back to Leads
          </Link>
        </header>

        <section className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Loaded Contacts
            </p>

            <p className="mt-3 text-3xl font-semibold">
              {totalContacts}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Current loaded result
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Primary Contacts
            </p>

            <p className="mt-3 text-3xl font-semibold">
              {primaryCount}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Marked as primary
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              With Email
            </p>

            <p className="mt-3 text-3xl font-semibold">
              {emailCount}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Reachable contacts
            </p>
          </div>
        </section>

        <form className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            name="search"
            defaultValue={search}
            placeholder="Search contact / email / title..."
            style={{ flex: '1 1 320px' }}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />

          <select
            name="primary"
            defaultValue={primary}
            className="w-[220px] rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All Contacts</option>
            <option value="true">Primary Only</option>
          </select>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
            >
              Apply
            </button>

            <Link
              href="/inside/crm/contacts"
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset
            </Link>
          </div>
        </form>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Contact Intelligence Table
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Showing latest 200 contacts.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-sm">
              <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 text-left">
                    Contact
                  </th>

                  <th className="px-5 py-3 text-left">
                    Company
                  </th>

                  <th className="px-5 py-3 text-left">
                    Title
                  </th>

                  <th className="px-5 py-3 text-left">
                    Email
                  </th>

                  <th className="px-5 py-3 text-left">
                    Phone
                  </th>

                  <th className="px-5 py-3 text-left">
                    LinkedIn
                  </th>

                  <th className="px-5 py-3 text-left">
                    Primary
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {contacts?.map((contact) => (
                  <tr
                    key={contact.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">
                        {contact.contact_name || '-'}
                      </div>
                    </td>

                    <td className="px-5 py-3">
                      <Link
                        href={`/inside/crm/leads/${contact.company_id}`}
                        className="font-medium text-slate-900 hover:text-blue-600 hover:underline"
                      >
                        {contact.company?.[0]?.company_name || '-'}
                      </Link>

                      <div className="mt-1 text-xs text-slate-500">
                        {contact.company?.[0]?.country || '-'}
                      </div>
                    </td>

                    <td className="px-5 py-3 text-slate-700">
                      {contact.job_title || '-'}
                    </td>

                    <td className="px-5 py-3 text-slate-700">
                      {contact.email || '-'}
                    </td>

                    <td className="px-5 py-3 text-slate-700">
                      {contact.phone || '-'}
                    </td>

                    <td className="px-5 py-3">
                      {contact.linkedin_url ? (
                        <a
                          href={contact.linkedin_url}
                          target="_blank"
                          className="text-blue-600 hover:underline"
                        >
                          Open
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>

                    <td className="px-5 py-3">
                      {contact.is_primary ? (
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                          Primary
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          -
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}