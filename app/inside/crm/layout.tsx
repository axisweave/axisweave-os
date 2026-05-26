import Link from 'next/link'

const navItems = [
  {
    label: 'Dashboard',
    href: '/inside/crm',
  },
  {
    label: 'Companies',
    href: '/inside/crm/companies',
  },
  {
    label: 'Leads',
    href: '/inside/crm/leads',
  },
  {
    label: 'Contacts',
    href: '/inside/crm/contacts',
  },
  {
    label: 'Activities',
    href: '/inside/crm/activities',
  },
  {
    label: 'Projects',
    href: '/inside/crm/projects',
  },
  {
    label: 'Events',
    href: '/inside/crm/events',
  },
]

export default function CrmLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="flex items-center gap-5 px-6 py-3 text-sm">
          
          <Link
            href="/inside"
            className="font-medium text-slate-500 transition hover:text-slate-900"
          >
            ← Workspace
          </Link>

          <div className="h-4 w-px bg-slate-200" />

          <div className="flex items-center gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {children}
    </div>
  )
}