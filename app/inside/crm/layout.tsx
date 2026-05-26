import Link from 'next/link'

export default function CrmLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div>
      <nav className="border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex items-center gap-4 text-sm">

          <Link
            href="/inside"
            className="text-slate-500 hover:text-slate-900"
          >
            ← Workspace
          </Link>

          <div className="h-4 w-px bg-slate-200" />

          <Link
            href="/inside/crm"
            className="font-medium text-slate-900"
          >
            Dashboard
          </Link>

          <Link
            href="/inside/crm/leads"
            className="text-slate-600"
          >
            Leads
          </Link>

          <Link
            href="/inside/crm/contacts"
            className="text-slate-600"
          >
            Contacts
          </Link>

        </div>
      </nav>

      {children}
    </div>
  )
}