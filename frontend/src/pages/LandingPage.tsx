import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { DashboardPreview } from "../components/landing/DashboardPreview";
import { FeaturesBento } from "../components/landing/FeaturesBento";
import { HeroSection } from "../components/landing/HeroSection";
import { HowItWorks } from "../components/landing/HowItWorks";
import {
  PlatformAccess,
  StatsSection,
  Testimonials,
} from "../components/landing/MarketingSections";

export function LandingPage() {
  const [stats, setStats] = useState<{
    active_jobs: number;
    verified_employers: number;
    candidates: number;
    applications_processed: number;
  } | null>(null);

  useEffect(() => {
    api
      .get<{
        active_jobs: number;
        verified_employers: number;
        candidates: number;
        applications_processed: number;
      }>("/api/dashboard/public-stats")
      .then(setStats)
      .catch(() => {
        // fallback handled cleanly in HeroSection
      });
  }, []);

  return (
    <div className="min-h-screen bg-[#05070D] bg-aurora-grid text-slate-100">
      <Navbar />
      <main>
        <HeroSection stats={stats} />
        <DashboardPreview />
        <FeaturesBento />
        <HowItWorks />
        <StatsSection />
        <Testimonials />
        <PlatformAccess />
      </main>
      <Footer />
    </div>
  );
}
