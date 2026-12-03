import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';

export const TeamPage: React.FC = () => {
  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data.data,
  });

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await api.get('/roles')).data.data,
  });

  return (
    <div>
      <PageHeader title="Team & Access" description="Manage staff accounts, roles, and RBAC permissions." />

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden mb-6">
        <div className="px-4 py-3 border-b border-[#E2E8F0] text-sm font-semibold">Team Members</div>
        <table className="w-full text-sm">
          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#64748B]">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Roles</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {(users || []).map((u: any) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium">
                  {u.firstName} {u.lastName}
                </td>
                <td className="px-4 py-3 text-[#64748B]">{u.email}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5 flex-wrap">
                    {(u.userRoles || []).map((ur: any) => (
                      <StatusBadge key={ur.role.id} status="CONFIRMED" label={ur.role.name} />
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] text-sm font-semibold">Roles & Permission Counts</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
          {(roles || []).map((r: any) => (
            <div key={r.id} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="text-sm font-semibold text-[#0F172A]">{r.name}</div>
              <div className="text-xs text-[#64748B] mt-1">{r.description}</div>
              <div className="mt-3 text-xs font-medium text-[#2563EB]">
                {r._count?.rolePermissions ?? 0} permissions · {r._count?.userRoles ?? 0} users
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
