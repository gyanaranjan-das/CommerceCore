import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck } from 'lucide-react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';

export const NotificationsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const markAll = useMutation({
    mutationFn: async () => api.patch('/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Real-time alerts for low stock, out-of-stock, and order events."
        actions={
          <button
            onClick={() => markAll.mutate()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F1F5F9]"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </button>
        }
      />

      <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
        {(data || []).map((rec: any) => (
          <div
            key={rec.id}
            className={`p-4 flex items-start justify-between gap-4 ${rec.isRead ? 'opacity-70' : 'bg-[#EFF6FF]/40'}`}
          >
            <div>
              <div className="flex items-center gap-2 mb-1">
                <StatusBadge status={rec.notification.type} />
                <span className="text-sm font-semibold text-[#0F172A]">{rec.notification.title}</span>
              </div>
              <p className="text-xs text-[#64748B]">{rec.notification.message}</p>
              <div className="text-[11px] text-[#94A3B8] mt-1">
                {new Date(rec.createdAt).toLocaleString()}
              </div>
            </div>
            {!rec.isRead && (
              <button
                onClick={() => markRead.mutate(rec.id)}
                className="text-xs font-medium text-[#2563EB] hover:underline shrink-0"
              >
                Mark read
              </button>
            )}
          </div>
        ))}
        {(!data || data.length === 0) && (
          <div className="p-8 text-center text-xs text-[#64748B]">No notifications yet.</div>
        )}
      </div>
    </div>
  );
};
