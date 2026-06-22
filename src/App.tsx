/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { InventoryProvider } from './context/InventoryContext';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { InboundForm } from './components/InboundForm';
import { ProcessForm } from './components/ProcessForm';
import { ScrapForm } from './components/ScrapForm';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <InventoryProvider>
      <div className="flex h-screen bg-slate-50 text-slate-800 font-sans overflow-hidden">
        <Sidebar activeTab={activeTab} onChangeTab={setActiveTab} />
        
        <main className="flex-1 overflow-auto p-8">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'inbound' && <InboundForm />}
            {activeTab === 'process' && <ProcessForm />}
            {activeTab === 'scrap' && <ScrapForm />}
          </div>
        </main>
      </div>
    </InventoryProvider>
  );
}
