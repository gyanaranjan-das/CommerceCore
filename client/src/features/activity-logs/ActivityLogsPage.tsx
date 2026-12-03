import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { PageHeader } from '../../components/shared/PageHeader';

export const ActivityLogsPage: React.FC = () => {
  const [moduleFilter, setModuleFilter] = useState('');

  const { data } = useQuery({
    queryKey: ['activity-logs', moduleFilter],
    queryFn: async () =>
      (await api.get('/activity-logs', { params: { module: moduleFilter || undefined } })).data.data,
  });

  return (
    <div>
      <PageHeader
        title="Activity Logs"
        description="Append-only audit trail of administrative and operational actions."
        actions={
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg"
          >
            <option value="">All Modules</option>
            <option value="auth">Auth</option>
            <option value="products">Products</option>
            <option value="inventory">Inventory</option>
            <option value="orders">Orders</option>
            <option value="users">Users</option>
            <option value="roles">Roles</option>
            <option value="settings">Settings</option>
          </select>
        }
      />

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#64748B]">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Module</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {(data || []).map((log: any) => (
              <tr key={log.id} className="hover:bg-[#F8FAFC]">
                <td className="px-4 py-3 font-medium">
                  {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#2563EB]">{log.action}</td>
                <td className="px-4 py-3 text-[#64748B] capitalize">{log.module}</td>
                <td className="px-4 py-3 text-xs text-[#64748B]">{log.entityType}</td>
                <td className="px-4 py-3 text-xs text-[#94A3B8]">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
