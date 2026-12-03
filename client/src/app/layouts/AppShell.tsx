import React, { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Boxes,
  ShoppingCart,
  Users,
  ChartNoAxesCombined,
  Bell,
  History,
  UserRound,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { useAuthStore } from '../../stores/authStore';
import { useUiStore } from '../../stores/uiStore';
import { api } from '../../services/api';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  perm?: string;
}

const MAIN_NAV: NavItem[] = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, perm: 'dashboard.read' },
  { label: 'Products', to: '/products', icon: Package, perm: 'products.read' },
  { label: 'Categories', to: '/categories', icon: Tags, perm: 'categories.read' },
  { label: 'Inventory', to: '/inventory', icon: Boxes, perm: 'inventory.read' },
  { label: 'Orders', to: '/orders', icon: ShoppingCart, perm: 'orders.read' },
  { label: 'Customers', to: '/customers', icon: Users, perm: 'customers.read' },
];

const INSIGHTS_NAV: NavItem[] = [
  { label: 'Analytics', to: '/analytics', icon: ChartNoAxesCombined, perm: 'dashboard.read' },
  { label: 'Activity Logs', to: '/activity-logs', icon: History, perm: 'activity-logs.read' },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'Team & Access', to: '/team', icon: UserRound, perm: 'users.read' },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Settings', to: '/settings', icon: Settings, perm: 'settings.read' },
];

export const AppShell: React.FC = () => {
  const { user, accessToken, refreshToken, clearAuth, hasPermission } = useAuthStore();
  const { sidebarCollapsed, mobileNavOpen, toggleSidebar, setMobileNavOpen } = useUiStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: unreadData } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => (await api.get('/notifications/unread-count')).data.data,
    enabled: Boolean(accessToken),
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (!accessToken) return;
    const socket = io('/', { auth: { token: accessToken } });
    socket.on('notification:new', (notif: { title: string; message: string }) => {
      toast.info(notif.title, { description: notif.message });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });
    return () => {
      socket.disconnect();
    };
  }, [accessToken, queryClient]);

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken });
      }
    } finally {
      clearAuth();
      navigate('/login');
    }
  };

  const renderGroup = (title: string, items: NavItem[]) => {
    const visible = items.filter((item) => !item.perm || hasPermission(item.perm));
    if (visible.length === 0) return null;
    return (
      <div className="mb-5">
        {!sidebarCollapsed && (
          <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            {title}
          </div>
        )}
        <nav className="space-y-0.5">
          {visible.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileNavOpen(false)}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#EFF6FF] text-[#2563EB]'
                      : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#E2E8F0]">
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-bold text-sm shrink-0">
            CC
          </div>
          {!sidebarCollapsed && (
            <div className="truncate">
              <div className="text-sm font-semibold text-[#0F172A] leading-tight">CommerceCore</div>
              <div className="text-[11px] text-[#64748B]">Operations Suite</div>
            </div>
          )}
        </div>
        <button
          onClick={toggleSidebar}
          className="hidden lg:flex p-1.5 rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          aria-label="Toggle sidebar"
        >
          {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {renderGroup('Operations', MAIN_NAV)}
        {renderGroup('Insights', INSIGHTS_NAV)}
        {renderGroup('Administration', ADMIN_NAV)}
      </div>

      <div className="p-3 border-t border-[#E2E8F0]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!sidebarCollapsed && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'}`}>
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setMobileNavOpen(false)} />
          <div className="relative w-[248px] h-full z-10">
            <button
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-md text-[#64748B] hover:bg-[#F1F5F9]"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-[#64748B] hidden sm:inline">
              Order & Inventory Control Center
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/notifications"
              className="relative p-2 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadData?.count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-semibold flex items-center justify-center">
                  {unreadData.count > 99 ? '99+' : unreadData.count}
                </span>
              )}
            </NavLink>

            <div className="flex items-center gap-2.5 pl-3 border-l border-[#E2E8F0]">
              <div className="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] flex items-center justify-center text-xs font-semibold">
                {user?.firstName?.[0]}
                {user?.lastName?.[0]}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-[#0F172A]">
                  {user?.firstName} {user?.lastName}
                </div>
                <div className="text-[11px] text-[#64748B] capitalize">
                  {user?.roles?.[0]?.replace('-', ' ') || 'Staff'}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
