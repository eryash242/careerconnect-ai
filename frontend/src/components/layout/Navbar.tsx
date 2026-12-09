import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  User as UserIcon,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";

export function Navbar() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "recruiter"
        ? "/recruiter"
        : "/student";

  const navLinks = [
    { label: "Explore Jobs", to: "/jobs" },
    { label: "AI Intelligence", to: "/#features" },
    { label: "Workflow", to: "/#how-it-works" },
    { label: "Platform Access", to: "/#access" },
  ];

  const handleLinkClick = (to: string) => {
    setMobileOpen(false);
    if (to.startsWith("/#")) {
      const id = to.slice(2);
      if (location.pathname !== "/") {
        navigate("/");
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
        }, 180);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      navigate(to);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/70 bg-[#05070D]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group flex items-center gap-2.5">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 shadow-[0_0_24px_-4px_rgba(139,92,246,0.75)]">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight text-white">
              CareerConnect <span className="text-cyan-300">AI</span>
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-400 sm:block">
              Talent Intelligence
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const active = location.pathname === item.to;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.to)}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-white/[0.08] text-white"
                    : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Badge tone="violet" className="capitalize">
                {user.role}
              </Badge>
              <Button
                variant="secondary"
                size="sm"
                icon={<LayoutDashboard className="h-3.5 w-3.5" />}
                onClick={() => navigate(dashboardPath)}
              >
                Dashboard
              </Button>
              <button
                type="button"
                onClick={() => navigate("/profile")}
                title="Profile settings"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/70 text-slate-300 transition hover:border-violet-400/50 hover:text-white"
              >
                <UserIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                title="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>
                Sign In
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate("/auth?mode=register")}
                icon={<ChevronRight className="h-3.5 w-3.5" />}
              >
                Get Started
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-200 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-slate-800/70 bg-[#070A14] md:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {navLinks.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleLinkClick(item.to)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/[0.06]"
                >
                  {item.label}
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                </button>
              ))}
              <div className="pt-3 flex flex-col gap-2 border-t border-slate-800/80">
                {user ? (
                  <>
                    <Button
                      variant="primary"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate(dashboardPath);
                      }}
                      icon={<Briefcase className="h-4 w-4" />}
                    >
                      Open {user.role.toUpperCase()} Dashboard
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                        navigate("/");
                      }}
                    >
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate("/auth");
                      }}
                    >
                      Sign In
                    </Button>
                    <Button
                      variant="primary"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate("/auth?mode=register");
                      }}
                    >
                      Create Free Account
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
