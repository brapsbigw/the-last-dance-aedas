import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { RegisterWizardPage } from '@/pages/RegisterWizardPage';
import { ParticipantDashboardPage } from '@/pages/ParticipantDashboardPage';
import { SelectEventPage } from '@/pages/SelectEventPage';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { CheckInScannerPage } from '@/pages/CheckInScannerPage';
import { GalleryPage } from '@/pages/GalleryPage';
import { PrivacyPolicyPage, TermsPage } from '@/pages/LegalPages';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-navy-obsidian text-ivory">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/entrar" element={<LoginPage />} />
              <Route path="/recuperar-passe" element={<ForgotPasswordPage />} />
              <Route path="/inscricao" element={<RegisterWizardPage />} />
              <Route path="/galeria" element={<GalleryPage />} />
              <Route path="/privacidade" element={<PrivacyPolicyPage />} />
              <Route path="/termos" element={<TermsPage />} />

              <Route
                path="/selecionar-evento"
                element={
                  <ProtectedRoute>
                    <SelectEventPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/area-pessoal"
                element={
                  <ProtectedRoute>
                    <ParticipantDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedAdminRoles={['superadmin', 'admin', 'payments_team']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/checkin"
                element={
                  <ProtectedRoute allowedAdminRoles={['superadmin', 'admin', 'checkin_team']}>
                    <CheckInScannerPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
