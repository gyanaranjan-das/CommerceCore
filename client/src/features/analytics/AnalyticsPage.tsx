import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { PageHeader } from '../../components/shared/PageHeader';

export const AnalyticsPage: React.FC = () => {
  const { data: overview } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: async () => (await api.get('/dashboard/overview?days=90')).data.data,
  });

  const { data: topProducts } = useQuery({
    queryKey: ['analytics-top-products'],
    queryFn: async () => (await api.get('/dashboard/top-products')).data.data,
  });

  return (
    <div>
      <PageHeader title="Analytics" description="90-day revenue, inventory valuation, and top-performing SKUs." />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <div className="text-xs text-[#64748B]">90-Day Revenue</div>
          <div className="text-2xl font-semibold mt-1">₹{Number(overview?.totalRevenue || 0).toLocaleString()}</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <div className="text-xs text-[#64748B]">Avg Order Value</div>
          <div className="text-2xl font-semibold mt-1">₹{Math.round(overview?.averageOrderValue || 0).toLocaleString()}</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <div className="text-xs text-[#64748B]">Inventory Valuation</div>
          <div className="text-2xl font-semibold mt-1">₹{Number(overview?.inventoryValuation || 0).toLocaleString()}</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <div className="text-xs text-[#64748B]">Total Stock Units</div>
          <div className="text-2xl font-semibold mt-1">{overview?.totalUnits ?? 0}</div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
        <h2 className="text-sm font-semibold text-[#0F172A] mb-4">Top-Selling Products</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#64748B]">
              <th className="pb-2">Product</th>
              <th className="pb-2">SKU</th>
              <th className="pb-2">Units Sold</th>
              <th className="pb-2">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {(topProducts || []).map((p: any) => (
              <tr key={p.sku}>
                <td className="py-2.5 font-medium">{p.productName}</td>
                <td className="py-2.5 font-mono text-xs text-[#64748B]">{p.sku}</td>
                <td className="py-2.5">{p._sum?.quantity ?? 0}</td>
                <td className="py-2.5 font-medium">₹{Number(p._sum?.lineTotal || 0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
