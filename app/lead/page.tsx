import React from 'react';
import LeadForm from '../../components/LeadForm';
import Footer from '../../components/Footer';

export default function LeadPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden selection:bg-sky-500/30 selection:text-sky-200">
      <main className="flex-1">
        <LeadForm />
      </main>
      <Footer />
    </div>
  );
}
