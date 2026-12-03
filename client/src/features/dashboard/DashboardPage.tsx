import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  IndianRupee,
  ShoppingCart,
  Package,
  Users,
  Clock,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { api } from '../../services/api';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';

export const DashboardPage: React.FC = () => {
  const [days, setDays] = useState(30);

  const overview = useQuery({
    queryKey: ['dashboard-overview', days],
    queryFn: async () => (await api.get(`/dashboard/overview?days=${days}`)).data.data,
  });

  const sales = useQuery({
    queryKey: ['dashboard-sales', days],
    queryFn: async () => (await api.get(`/dashboard/sales?days=${days}`)).data.data,
  });

  const orderStats = useQuery({
    queryKey: ['dashboard-orders'],
    queryFn: async () => (await api.get('/dashboard/orders')).data.data,
  });

  const invStats = useQuery({
    queryKey: ['dashboard-inventory'],
    queryFn: async () => (await api.get('/dashboard/inventory')).data.data,
  });

  const activity = useQuery({
    queryKey: ['dashboard-activity'],
    queryFn: async () => (await api.get('/dashboard/recent-activity')).data.data,
  });

  const refreshAll = () => {
    overview.refetch();
    sales.refetch();
    orderStats.refetch();
    invStats.refetch();
    activity.refetch();
  };

  const kpis = [
    { label: 'Total Revenue', value: `₹${Number(overview.data?.totalRevenue || 0).toLocaleString()}`, icon: IndianRupee, to: '/orders' },
    { label: 'Total Orders', value: overview.data?.totalOrders ?? 0, icon: ShoppingCart, to: '/orders' },
    { label: 'Total Products', value: overview.data?.totalProducts ?? 0, icon: Package, to: '/products' },
    { label: 'Total Customers', value: overview.data?.totalCustomers ?? 0, icon: Users, to: '/customers' },
    { label: 'Pending Orders', value: overview.data?.pendingOrders ?? 0, icon: Clock, to: '/orders?status=PENDING' },
    { label: 'Low Stock Alerts', value: (overview.data?.lowStockCount ?? 0) + (overview.data?.outOfStockCount ?? 0), icon: AlertTriangle, to: '/inventory' },
  ];

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Real-time operational snapshot across products, inventory, and orders."
        actions={
          <>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A]"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <button
              onClick={refreshAll}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F1F5F9]"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link
              key={k.label}
              to={k.to}
              className="bg-white border border-[#E2E8F0] rounded-xl p-4 hover:border-[#BFDBFE] transition-colors"
            >
              <div className="flex items-center justify-between text-[#64748B] mb-2">
                <span className="text-xs font-medium">{k.label}</span>
                <Icon className="w-4 h-4 text-[#2563EB]" />
              </div>
              <div className="text-2xl font-semibold text-[#0F172A]">{k.value}</div>
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">Sales Overview</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales.data || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#2563EB" fill="#EFF6FF" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">Order Status Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orderStats.data?.distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">Recent Orders</h2>
            <Link to="/orders" className="text-xs font-medium text-[#2563EB] hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#64748B]">
                  <th className="pb-2">Order</th>
                  <th className="pb-2">Customer</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(orderStats.data?.recentOrders || []).map((o: any) => (
                  <tr key={o.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 font-medium">
                      <Link to={`/orders/${o.id}`} className="text-[#2563EB] hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 text-[#64748B]">
                      {o.customer?.firstName} {o.customer?.lastName}
                    </td>
                    <td className="py-2.5 font-medium">₹{Number(o.totalAmount).toLocaleString()}</td>
                    <td className="py-2.5">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
                {(!orderStats.data?.recentOrders || orderStats.data.recentOrders.length === 0) && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-[#64748B]">
                      No orders yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">Low Stock Alerts</h2>
            <Link to="/inventory" className="text-xs font-medium text-[#2563EB] hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-3">
            {(invStats.data?.lowStock || []).map((item: any) => (
              <div key={item.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div>
                  <div className="text-xs font-semibold text-[#0F172A]">
                    {item.product?.name || item.variant?.name}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    SKU: {item.product?.sku || item.variant?.sku}
                  </div>
                </div>
                <StatusBadge
                  status={item.availableStock <= 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK'}
                  label={`${item.availableStock} left`}
                />
              </div>
            ))}
            {(!invStats.data?.lowStock || invStats.data.lowStock.length === 0) && (
              <p className="text-xs text-[#64748B] text-center py-6">All stock levels are healthy.</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mt-6 bg-white border border-[#E2E8F0] rounded-xl p-5">
        <h2 className="text-sm font-semibold text-[#0F172A] mb-3">Recent Activity</h2>
        <div className="divide-y divide-[#E2E8F0]">
          {(activity.data || []).slice(0, 6).map((log: any) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="font-medium text-[#0F172A]">
                  {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'}
                </span>{' '}
                <span className="text-[#64748B]">performed</span>{' '}
                <span className="font-mono text-[#2563EB]">{log.action}</span>{' '}
                <span className="text-[#64748B]">in {log.module}</span>
              </div>
              <span className="text-[#94A3B8]">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
