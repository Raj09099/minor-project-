import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';

// Public Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import FindWorkersPage from './pages/FindWorkersPage';
import PublicProfilePage from './pages/PublicProfilePage';

// Worker Pages
import WorkerDashboard from './pages/WorkerDashboard';
import WorkerProfile from './pages/WorkerProfile';
import WorkerSkills from './pages/WorkerSkills';
import WorkerEvidence from './pages/WorkerEvidence';
import WorkerExperience from './pages/WorkerExperience';

// Verifier Pages
import VerifierDashboard from './pages/VerifierDashboard';
import VerifierReviewPage from './pages/VerifierReviewPage';
import VerifierWorkersPage from './pages/VerifierWorkersPage';

// Employer Pages
import EmployerDashboard from './pages/EmployerDashboard';
import SavedProfilesPage from './pages/SavedProfilesPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/workers" element={<FindWorkersPage />} />
          <Route path="/profile/:id" element={<PublicProfilePage />} />

          {/* Worker Dashboard Routes */}
          <Route path="/worker" element={<DashboardLayout allowedRole="worker" />}>
            <Route index element={<Navigate to="/worker/dashboard" replace />} />
            <Route path="dashboard" element={<WorkerDashboard />} />
            <Route path="profile" element={<WorkerProfile />} />
            <Route path="skills" element={<WorkerSkills />} />
            <Route path="evidence" element={<WorkerEvidence />} />
            <Route path="experience" element={<WorkerExperience />} />
          </Route>

          {/* Verifier Dashboard Routes */}
          <Route path="/verifier" element={<DashboardLayout allowedRole="verifier" />}>
            <Route index element={<Navigate to="/verifier/dashboard" replace />} />
            <Route path="dashboard" element={<VerifierDashboard />} />
            <Route path="reviews" element={<VerifierReviewPage />} />
            <Route path="workers" element={<VerifierWorkersPage />} />
          </Route>

          {/* Employer Dashboard Routes */}
          <Route path="/employer" element={<DashboardLayout allowedRole="employer" />}>
            <Route index element={<Navigate to="/employer/dashboard" replace />} />
            <Route path="dashboard" element={<EmployerDashboard />} />
            <Route path="saved" element={<SavedProfilesPage />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
