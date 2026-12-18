import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import EmailVerificationBanner from '../common/EmailVerificationBanner';

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Navbar
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        sidebarOpen={sidebarOpen}
      />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main id="main-content" tabIndex={-1} className="pt-16 md:pl-64 scroll-mt-20 focus:outline-none">
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          <EmailVerificationBanner />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
