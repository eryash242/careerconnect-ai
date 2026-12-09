import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CheckCheck,
  ExternalLink,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { cn, formatRelativeDate } from "../../lib/utils";
import type { NotificationItem } from "../../types";
import { Badge } from "../ui/Badge";

export interface NavTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface DashboardShellProps {
  title: string;
  subtitle: string;
  tabs: NavTabItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  tabs,
  activeTab,
  onTabChange,
  actions,
  children,
}: DashboardShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const data = await api.get<{ notifications: NotificationItem[]; unread_count: number }>(
        "/api/notifications"
      );
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
    } catch {
      // silent background check
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const markRead = async (id: string) => {
    try {
      await api.patch(`/api/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.post("/api/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <Link to="/" className="flex items-center gap-2.5 px-2 pt-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 shadow-glow">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="font-display text-sm font-bold text-white">CareerConnect AI</p>
            <p className="text-[10px] uppercase tracking-widest text-slate-400">
              {user?.role} workspace
            </p>
          </div>
        </Link>

        <nav className="space-y-1" aria-label="Dashboard sections">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onTabChange(tab.id);
                  setSidebarOpen(false);
                }}
                className={cn(
                  "group relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-gradient-to-r from-violet-600/25 via-indigo-600/15 to-transparent text-white border border-violet-400/30"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100 border border-transparent"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span className={active ? "text-violet-300" : "text-slate-400 group-hover:text-slate-200"}>
                    {tab.icon}
                  </span>
                  {tab.label}
                </span>
                {tab.badge !== undefined && Number(tab.badge) > 0 && (
                  <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[11px] font-semibold text-violet-200">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-800/80 pt-4">
        <Link
          to="/jobs"
          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
        >
          <span>Public Job Board</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <Link
          to="/profile"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
        >
          <Settings className="h-3.5 w-3.5" />
          Profile & Preferences
        </Link>
        <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 p-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/");
            }}
            title="Sign out"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#05070D] bg-aurora-grid text-slate-100 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/70 bg-[#070B14]/85 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-800 bg-[#070B14] lg:hidden"
            >
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-800/70 bg-[#05070D]/80 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-200 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <h1 className="font-display text-lg font-bold text-white sm:text-xl">{title}</h1>
                <p className="text-xs text-slate-400">{subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {actions}

              {/* Notification Center */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    if (!notifOpen) void loadNotifications();
                  }}
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/80 text-slate-300 transition hover:border-violet-400/50 hover:text-white"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      className="glass-panel absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-700/70 bg-[#090D18]/95 shadow-2xl sm:w-96"
                    >
                      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">Notifications</span>
                          {unreadCount > 0 && <Badge tone="violet">{unreadCount} new</Badge>}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void markAllRead()}
                            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 divide-y divide-slate-800/60 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-slate-400">
                            You're all caught up.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => void markRead(n.id)}
                              className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition hover:bg-white/[0.04] ${
                                !n.is_read ? "bg-violet-500/[0.06]" : ""
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-white">{n.title}</span>
                                <span className="text-[10px] text-slate-500">
                                  {formatRelativeDate(n.created_at)}
                                </span>
                              </div>
                              <p className="text-xs leading-relaxed text-slate-300">{n.message}</p>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
