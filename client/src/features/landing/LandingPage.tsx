import React from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { DashboardShowcase } from './components/DashboardShowcase';
import { ValueStrip } from './components/ValueStrip';
import { FeaturesSection } from './components/FeaturesSection';
import { ModulesSection } from './components/ModulesSection';
import { WorkflowSection } from './components/WorkflowSection';
import { VisibilitySection } from './components/VisibilitySection';
import { BenefitsSection } from './components/BenefitsSection';
import { FAQSection } from './components/FAQSection';
import { CTASection } from './components/CTASection';
import { Footer } from './components/Footer';

export const LandingPage: React.FC = () => (
  <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
    <Navbar />
    <main>
      <HeroSection />
      <DashboardShowcase />
      <ValueStrip />
      <FeaturesSection />
      <ModulesSection />
      <WorkflowSection />
      <VisibilitySection />
      <BenefitsSection />
      <FAQSection />
      <CTASection />
    </main>
    <Footer />
  </div>
);
