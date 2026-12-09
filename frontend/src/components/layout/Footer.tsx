import { Link } from "react-router-dom";
import { ArrowUpRight, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/70 bg-[#04060B]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="font-display text-lg font-bold text-white">CareerConnect AI</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Discover Talent. Unlock Opportunities. An intelligent recruitment and career-readiness
              platform combining semantic matching, automated resume audits, and verified hiring pipelines.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/jobs" className="hover:text-white">
                  Explore Live Jobs
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-white">
                  Student Workspace
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-white">
                  Recruiter Pipeline
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-white">
                  Admin Governance
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Intelligence Stack
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-1">
                Resume Intelligence <ArrowUpRight className="h-3 w-3 text-cyan-400" />
              </li>
              <li>TF-IDF & Skill Graph Scoring</li>
              <li>Skill Gap Roadmaps</li>
              <li>Hybrid Gemini / NLP Fallback</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800/70 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} CareerConnect AI. Built for modern talent teams.</p>
          <p className="font-mono text-[11px] text-slate-400">
            FastAPI · MongoDB · React · TypeScript · JWT Secured
          </p>
        </div>
      </div>
    </footer>
  );
}
