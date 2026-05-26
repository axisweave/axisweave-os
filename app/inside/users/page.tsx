import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export default async function UsersPage() {
  const supabase = await createClient()

  const {
  data: { user },
} = await supabase.auth.getUser()

const { data: currentUser } = await supabase
  .from('app_users')
  .select('role')
  .eq('id', user?.id)
  .single()

if (currentUser?.role !== 'admin') {
  return (
    <main className="min-h-screen bg-[#f5f7fb] p-8 text-slate-900">
      <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-red-600">
          Access Denied
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          You do not have permission to access User Management.
        </p>
        <Link
          href="/inside"
          className="mt-5 inline-flex rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white"
        >
          Back to Workspace
        </Link>
      </div>
    </main>
  )
}

  const { data: users, error } = await supabase
    .from('app_users')
    .select('email, full_name, role, status, can_export, can_delete, can_manage_users')
    .order('created_at', { ascending: false })

  if (error) {
    return (
      <main className="min-h-screen bg-[#f5f7fb] p-8 text-slate-900">
        <h1 className="text-2xl font-semibold text-red-600">Users Error</h1>
        <pre className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {JSON.stringify(error, null, 2)}
        </pre>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="mx-auto max-w-[1200px] px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
  <div>
    <Link
      href="/inside"
      className="text-sm text-slate-500 hover:text-slate-900"
    >
      ← Workspace
    </Link>

    <h1 className="mt-3 text-3xl font-semibold">User Management</h1>
  </div>
</div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 text-left">User</th>
                <th className="px-5 py-3 text-left">Role</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-left">Export</th>
                <th className="px-5 py-3 text-left">Delete</th>
                <th className="px-5 py-3 text-left">Manage Users</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {users?.map((user) => (
                <tr key={user.email}>
                  <td className="px-5 py-4">
                    <p className="font-medium">{user.full_name || '-'}</p>
                    <p className="mt-1 text-xs text-slate-500">{user.email}</p>
                  </td>
                  <td className="px-5 py-4">{user.role}</td>
                  <td className="px-5 py-4">{user.status}</td>
                  <td className="px-5 py-4">{user.can_export ? 'Yes' : 'No'}</td>
                  <td className="px-5 py-4">{user.can_delete ? 'Yes' : 'No'}</td>
                  <td className="px-5 py-4">
                    {user.can_manage_users ? 'Yes' : 'No'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  )
}