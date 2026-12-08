import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/layouts/AppShell";
import { AllocationsPage } from "@/pages/AllocationsPage";
import { ActivityLogsPage } from "@/pages/ActivityLogsPage";
import { AssetCategoriesPage } from "@/pages/AssetCategoriesPage";
import { AssetsPage } from "@/pages/AssetsPage";
import { AuditsPage } from "@/pages/AuditsPage";
import { BookingsPage } from "@/pages/BookingsPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DepartmentsPage } from "@/pages/DepartmentsPage";
import { EmployeesPage } from "@/pages/EmployeesPage";
import { MaintenancePage } from "@/pages/MaintenancePage";
import { MyAssetsPage } from "@/pages/MyAssetsPage";
import { ReturnsPage } from "@/pages/ReturnsPage";
import { RolesPage } from "@/pages/RolesPage";
import { SearchResultsPage } from "@/pages/SearchResultsPage";
import { SystemStatusPage } from "@/pages/SystemStatusPage";
import { TransfersPage } from "@/pages/TransfersPage";
import { ChangePasswordPage } from "@/pages/auth/ChangePasswordPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { SignupPage } from "@/pages/auth/SignupPage";
import { LandingPage } from "@/pages/LandingPage";
import { WorkflowPage } from "@/pages/WorkflowPage";
import { RequestsPage } from "@/pages/RequestsPage";
import { BorrowingsPage } from "@/pages/BorrowingsPage";
import { PrivacyPolicyPage } from "@/pages/PrivacyPolicyPage";
import { TermsPage } from "@/pages/TermsPage";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/status" element={<SystemStatusPage />} />

      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicOnlyRoute>
            <SignupPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicOnlyRoute>
            <ForgotPasswordPage />
          </PublicOnlyRoute>
        }
      />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route
        path="/dashboard"
        element={
          <Shell>
            <DashboardPage />
          </Shell>
        }
      />
      <Route
        path="/change-password"
        element={
          <Shell>
            <ChangePasswordPage />
          </Shell>
        }
      />
      <Route
        path="/my-assets"
        element={
          <Shell>
            <MyAssetsPage />
          </Shell>
        }
      />
      <Route
        path="/departments"
        element={
          <Shell>
            <DepartmentsPage />
          </Shell>
        }
      />
      <Route
        path="/employees"
        element={
          <Shell>
            <EmployeesPage />
          </Shell>
        }
      />
      <Route
        path="/roles"
        element={
          <Shell>
            <RolesPage />
          </Shell>
        }
      />
      <Route
        path="/asset-categories"
        element={
          <Shell>
            <AssetCategoriesPage />
          </Shell>
        }
      />
      <Route
        path="/assets"
        element={
          <Shell>
            <AssetsPage />
          </Shell>
        }
      />
      <Route
        path="/allocations"
        element={
          <Shell>
            <AllocationsPage />
          </Shell>
        }
      />
      <Route
        path="/transfers"
        element={
          <Shell>
            <TransfersPage />
          </Shell>
        }
      />
      <Route
        path="/returns"
        element={
          <Shell>
            <ReturnsPage />
          </Shell>
        }
      />
      <Route
        path="/bookings"
        element={
          <Shell>
            <BookingsPage />
          </Shell>
        }
      />
      <Route
        path="/maintenance"
        element={
          <Shell>
            <MaintenancePage />
          </Shell>
        }
      />
      <Route
        path="/audits"
        element={
          <Shell>
            <AuditsPage />
          </Shell>
        }
      />
      <Route
        path="/activity-logs"
        element={
          <Shell>
            <ActivityLogsPage />
          </Shell>
        }
      />
      <Route
        path="/requests"
        element={
          <Shell>
            <RequestsPage />
          </Shell>
        }
      />
      <Route
        path="/borrowings"
        element={
          <Shell>
            <BorrowingsPage />
          </Shell>
        }
      />
      <Route
        path="/search"
        element={
          <Shell>
            <SearchResultsPage />
          </Shell>
        }
      />

      <Route path="/" element={<LandingPage />} />
      <Route path="/workflow" element={<WorkflowPage />} />
      <Route path="/privacy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
