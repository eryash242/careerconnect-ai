import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Save, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import type { User, WorkMode } from "../types";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Navbar } from "../components/layout/Navbar";

export function ProfileSettingsPage() {
  const { user, setUserDirect } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [headline, setHeadline] = useState(user?.headline || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [location, setLocation] = useState(user?.location || "");
  const [education, setEducation] = useState(user?.education || "");
  const [targetRole, setTargetRole] = useState(user?.target_role || "Full-Stack Engineer");
  const [expYears, setExpYears] = useState(String(user?.experience_years ?? 0));
  const [workMode, setWorkMode] = useState<WorkMode>(user?.preferred_work_mode || "remote");
  const [githubUrl, setGithubUrl] = useState(user?.github_url || "");
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedin_url || "");
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolio_url || "");
  const [companyName, setCompanyName] = useState(user?.company_name || "");
  const [companyWebsite, setCompanyWebsite] = useState(user?.company_website || "");
  const [skills, setSkills] = useState<string[]>(user?.skills || []);
  const [newSkill, setNewSkill] = useState("");
  const [saving, setSaving] = useState(false);

  const addSkill = () => {
    const clean = newSkill.trim();
    if (!clean) return;
    if (!skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkills((prev) => [...prev, clean]);
    }
    setNewSkill("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put<{ user: User }>("/api/auth/profile", {
        name,
        headline,
        bio,
        location,
        education,
        target_role: targetRole,
        experience_years: Number(expYears) || 0,
        preferred_work_mode: workMode,
        github_url: githubUrl,
        linkedin_url: linkedinUrl,
        portfolio_url: portfolioUrl,
        company_name: companyName,
        company_website: companyWebsite,
        skills,
      });
      setUserDirect(res.user);
      toast("Profile updated", "success", `Completion: ${res.user.profile_completion}%`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const backPath =
    user?.role === "admin" ? "/admin" : user?.role === "recruiter" ? "/recruiter" : "/student";

  return (
    <div className="min-h-screen bg-[#05070D] bg-aurora-grid text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(backPath)}
              icon={<ArrowLeft className="h-4 w-4" />}
            >
              Back to Dashboard
            </Button>
            <h1 className="mt-2 font-display text-2xl font-bold text-white">
              Profile & Career Preferences
            </h1>
          </div>
          {user?.profile_completion !== undefined && (
            <Badge tone="cyan">{user.profile_completion}% Complete</Badge>
          )}
        </div>

        <Card padding="lg">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Bio / Summary</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 p-3 text-sm text-white focus:border-violet-400 focus:outline-none"
              />
            </div>

            {user?.role === "recruiter" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Company Website
                  </label>
                  <input
                    type="url"
                    value={companyWebsite}
                    onChange={(e) => setCompanyWebsite(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Target Role
                    </label>
                    <input
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Experience (Years)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="40"
                      value={expYears}
                      onChange={(e) => setExpYears(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Preferred Work Mode
                    </label>
                    <select
                      value={workMode}
                      onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                      className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                    >
                      <option value="remote">Remote</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="onsite">Onsite</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Education</label>
                  <input
                    type="text"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">GitHub URL</label>
                    <input
                      type="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">LinkedIn URL</label>
                    <input
                      type="url"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Portfolio URL</label>
                    <input
                      type="url"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Skills Tag Manager */}
            <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
              <label className="block text-xs font-medium text-slate-300">
                Skills ({skills.length})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="Add a skill (e.g. Kubernetes, PyTorch, TypeScript)..."
                  className="h-10 flex-1 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={addSkill}
                  icon={<Plus className="h-4 w-4" />}
                >
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-medium text-violet-200"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
                      aria-label={`Remove ${s}`}
                      className="rounded-full p-0.5 hover:bg-white/15"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                variant="primary"
                loading={saving}
                icon={<Save className="h-4 w-4" />}
              >
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      </main>
    </div>
  );
}
