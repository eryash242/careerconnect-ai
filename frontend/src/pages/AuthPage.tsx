import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  GraduationCap,
  Lock,
  Shield,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const initialRole = searchParams.get("role") === "recruiter" ? "recruiter" : "student";

  const { user, login, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [role, setRole] = useState<"student" | "recruiter">(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(
        user.role === "admin" ? "/admin" : user.role === "recruiter" ? "/recruiter" : "/student",
        { replace: true }
      );
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const signedIn =
        mode === "login"
          ? await login(email, password)
          : await register({
              name,
              email,
              password,
              role,
              company_name: role === "recruiter" ? companyName : undefined,
            });
      toast(`Welcome back, ${signedIn.name}`, "success");
      navigate(
        signedIn.role === "admin"
          ? "/admin"
          : signedIn.role === "recruiter"
            ? "/recruiter"
            : "/student"
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : "Authentication failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, label: string) => {
    setSubmitting(true);
    try {
      const signedIn = await login(demoEmail, "Career@2026");
      toast(`Signed in as ${label}`, "success", `Active workspace: ${signedIn.role}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Demo sign-in failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05070D] bg-aurora-grid px-4 py-10 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto mb-8 flex max-w-5xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 shadow-glow">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-display text-lg font-bold text-white">CareerConnect AI</span>
        </Link>
        <Link to="/jobs" className="text-xs font-medium text-slate-300 hover:text-white">
          Browse Live Jobs →
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-12"
      >
        {/* Left Auth Card */}
        <Card className="lg:col-span-7" padding="lg">
          <div className="mb-6 flex items-center justify-between border-b border-slate-800/80 pb-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                {mode === "login" ? "Sign in to your workspace" : "Create your CareerConnect account"}
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                JWT-secured authentication backed by MongoDB.
              </p>
            </div>
            <div className="flex rounded-xl border border-slate-800 bg-slate-950/70 p-1 text-xs">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  mode === "login" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  mode === "register" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                Register
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: "student", label: "Student / Candidate", icon: GraduationCap },
                    { id: "recruiter", label: "Recruiter / Employer", icon: Briefcase },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = role === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRole(opt.id as "student" | "recruiter")}
                        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition ${
                          active
                            ? "border-violet-400/60 bg-violet-500/15 text-white"
                            : "border-slate-800 bg-slate-950/50 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? "text-cyan-300" : "text-slate-500"}`} />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="cc-input h-11 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                  />
                  <span className="cc-error-msg mt-1 hidden text-xs text-rose-300">
                    Enter your full name (at least 2 characters).
                  </span>
                </div>

                {role === "recruiter" && (
                  <div>
                    <label htmlFor="auth-company" className="mb-1.5 block text-xs font-medium text-slate-300">
                      Company Name
                    </label>
                    <input
                      id="auth-company"
                      type="text"
                      required
                      minLength={2}
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Axiom Labs"
                      className="cc-input h-11 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <span className="mb-1.5 block text-[11px] text-slate-500">Format: you@company.com</span>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="cc-input h-11 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
              />
              <span className="cc-error-msg mt-1 hidden text-xs text-rose-300">
                Enter a valid email address such as you@domain.com.
              </span>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-slate-300">
                Password
              </label>
              {mode === "register" && (
                <span className="mb-1.5 block text-[11px] text-slate-500">
                  Minimum 8 characters required
                </span>
              )}
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="cc-input h-11 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
              />
              <span className="cc-error-msg mt-1 hidden text-xs text-rose-300">
                Password must be at least 8 characters.
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
              icon={<ArrowRight className="h-4 w-4" />}
            >
              {mode === "login" ? "Sign In" : "Create Account"}
            </Button>
          </form>
        </Card>

        {/* Right Instant Demo Access */}
        <Card className="flex flex-col justify-between gap-6 lg:col-span-5" padding="lg">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200">
              <Lock className="h-3.5 w-3.5" /> Instant Demo Access
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Evaluate every role with live MongoDB data
            </h2>
            <p className="text-xs leading-relaxed text-slate-400">
              Launch any pre-seeded workspace with real JWT authentication, seeded resumes, live job
              postings, applications, and scheduled interviews.
            </p>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoLogin("student@careerconnect.ai", "Aarav Mehta (Student)")}
                className="flex w-full items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/70 p-3.5 text-left transition hover:border-violet-400/50 hover:bg-slate-800/80"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Student Workspace</p>
                    <p className="font-mono text-[11px] text-slate-400">student@careerconnect.ai</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoLogin("recruiter@careerconnect.ai", "Elena Vance (Recruiter)")}
                className="flex w-full items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/70 p-3.5 text-left transition hover:border-cyan-400/50 hover:bg-slate-800/80"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Recruiter Workspace</p>
                    <p className="font-mono text-[11px] text-slate-400">recruiter@careerconnect.ai</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoLogin("admin@careerconnect.ai", "Nadia Kapoor (Admin)")}
                className="flex w-full items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/70 p-3.5 text-left transition hover:border-emerald-400/50 hover:bg-slate-800/80"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                    <Shield className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Admin Governance</p>
                    <p className="font-mono text-[11px] text-slate-400">admin@careerconnect.ai</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </div>

          <p className="border-t border-slate-800/80 pt-4 font-mono text-[11px] text-slate-500">
            Demo password: Career@2026
          </p>
        </Card>
      </motion.div>
    </div>
  );
}
