import React, { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../../services/api';
import { PageHeader } from '../../components/shared/PageHeader';

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data.data,
  });

  useEffect(() => {
    if (settings) {
      const map: Record<string, string> = {};
      for (const s of settings) {
        map[s.key] = String(s.value);
      }
      setValues(map);
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () =>
      api.patch('/settings', {
        settings: Object.entries(values).map(([key, value]) => ({ key, value })),
      }),
    onSuccess: () => {
      toast.success('Settings saved');
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to save settings'),
  });

  return (
    <div>
      <PageHeader title="Settings" description="Configure business localization, inventory thresholds, and invoice prefixes." />

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 max-w-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          {Object.entries(values).map(([key, val]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-[#0F172A] mb-1 font-mono">{key}</label>
              <input
                value={val}
                onChange={(e) => setValues({ ...values, [key]: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
              />
            </div>
          ))}
          <div className="pt-2">
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="px-4 py-2 text-sm font-medium bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg"
            >
              {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
