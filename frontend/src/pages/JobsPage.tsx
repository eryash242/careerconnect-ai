import { useSearchParams } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { JobExplorer } from "../components/jobs/JobExplorer";
import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";

export function JobsPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  return (
    <div className="min-h-screen bg-[#05070D] bg-aurora-grid text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            Verified Talent Marketplace
          </div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Explore Live Opportunities
          </h1>
          <p className="max-w-2xl text-sm text-slate-400">
            Search across active roles from verified engineering teams. Sign in as a student to see
            personalized AI compatibility scores on every card.
          </p>
        </div>

        <JobExplorer initialQuery={initialQuery} />
      </main>
      <Footer />
    </div>
  );
}
