import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../../components/Navbar';
import ExpoSection from '../../components/ExpoSection';
import Footer from '../../components/Footer';
import { serverStore } from '../../lib/serverStore';
import { resolveStoreExpos } from '../../lib/storeTypes';

export const dynamic = 'force-dynamic';

export default async function ExposPage() {
  const snap = await serverStore.getSnapshot();
  const initialExpos = resolveStoreExpos(snap.settings?.expos);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917] font-body selection:bg-[#f6e9ee] selection:text-[#7a1c3b] pb-24">
      <Navbar showSearch={false} />

      <main className="flex-1">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#EFE8E1] text-xs font-semibold text-[#1C1917] hover:text-[#7A1C3B] shadow-2xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#7A1C3B]" />
            <span>Back to Home</span>
          </Link>
        </div>

        <ExpoSection initialExpos={initialExpos} />
      </main>

      <Footer />
    </div>
  );
}
