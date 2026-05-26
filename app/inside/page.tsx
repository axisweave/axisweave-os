import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

async function signOut() {
  'use server'

  const supabase = await createClient()

  await supabase.auth.signOut()

  redirect('/login')
}
export default async function InsidePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: appUser } = await supabase
    .from('app_users')
    .select('full_name, role')
    .eq('id', user?.id)
    .single()

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="mx-auto max-w-[1600px] px-8 py-10">
        <header className="mb-10 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-blue-600">
              AXISWEAVE OS
            </p>

            <h1 className="mt-2 text-5xl font-semibold tracking-tight">
              Internal Workspace
            </h1>

            <p className="mt-4 max-w-2xl text-sm text-slate-600">
              Exhibition intelligence, CRM, AI systems, and global project operations.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <p className="text-sm font-medium">
              {appUser?.full_name || user?.email || 'User'}
            </p>

            <p className="mt-1 text-xs text-emerald-600">
              {appUser?.role || 'user'} · System Online
            </p>

            <form action={signOut}>
  <button
    type="submit"
    className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
  >
    Sign Out
  </button>
</form>

          </div>
        </header>

        <section className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          <WorkspaceCard
            title="CRM Workspace"
            description="Lead management, contacts, follow-ups, and sales pipeline."
            href="/inside/crm"
            button="Open CRM"
          />

          <WorkspaceCard
            title="Exhibition Intelligence"
            description="Global exhibition schedules, venues, organizers, and market tracking."
            href="#"
            button="Coming Soon"
          />

          <WorkspaceCard
            title="AI Systems"
            description="Marketing strategy AI, booth analyzer, and proposal systems."
            href="#"
            button="Coming Soon"
          />

          <WorkspaceCard
            title="Projects"
            description="Project execution, suppliers, logistics, and installation operations."
            href="#"
            button="Coming Soon"
          />

          {appUser?.role === 'admin' && (
  <WorkspaceCard
    title="User Management"
    description="Manage users, roles, permissions, and internal access."
    href="/inside/users"
    button="Open Users"
  />
)}
        </section>
      </div>
    </main>
  )
}

function WorkspaceCard({
  title,
  description,
  href,
  button,
}: {
  title: string
  description: string
  href: string
  button: string
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex h-full flex-col justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            {title}
          </h2>

          <p className="mt-4 text-sm leading-6 text-slate-600">
            {description}
          </p>
        </div>

        <Link
          href={href}
          className="mt-8 inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white hover:bg-slate-800"
        >
          {button}
        </Link>
      </div>
    </div>
  )
}