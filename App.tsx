
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabaseClient';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardPage from './pages/DashboardPage';
import POSPage from './pages/POSPage';
import CustomersPage from './pages/CustomersPage';
import ProductsPage from './pages/ProductsPage';
import PrizesPage from './pages/PrizesPage';
import ReportsPage from './pages/ReportsPage';
import LoginPage from './pages/LoginPage';
import SettingsPage from './pages/SettingsPage';
import PontuationPage from './pages/PontuationPage';
import ExtractPage from './pages/ExtractPage';
import WhatsAppPage from './pages/WhatsAppPage';
import Spinner from './components/Spinner';
import UpdatePasswordPage from './pages/UpdatePasswordPage';

const ProtectedLayout: React.FC<{ user: Session['user'] }> = ({ user }) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    return (
        <div className="flex h-screen bg-dark text-light">
            <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header user={user} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-dark p-8">
                    <Routes>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/pos" element={<POSPage />} />
                        <Route path="/pontuation" element={<PontuationPage />} />
                        <Route path="/extract" element={<ExtractPage />} />
                        <Route path="/whatsapp" element={<WhatsAppPage />} />
                        <Route path="/customers" element={<CustomersPage />} />
                        <Route path="/products" element={<ProductsPage />} />
                        <Route path="/prizes" element={<PrizesPage />} />
                        <Route path="/reports" element={<ReportsPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
};


const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <Spinner fullscreen />;
  }
  
  return (
    <HashRouter>
      <Routes>
         <Route 
            path="/login"
            element={
                !session ? <LoginPage /> : <Navigate to="/dashboard" replace />
            }
         />
         <Route
            path="/update-password"
            element={
                // This route should be accessible when there's no session, but also when a user is logged in and wants to change password from a recovery link.
                // Supabase handles the session from the URL hash, so we don't need to check for session here.
                <UpdatePasswordPage />
            }
         />
         <Route
            path="/*"
            element={
                session ? <ProtectedLayout user={session.user} /> : <Navigate to="/login" replace />
            }
         />
      </Routes>
    </HashRouter>
  );
};

export default App;
