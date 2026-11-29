
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import MainLayout from "./layouts/MainLayout";

import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import Dashboard from "./pages/Dashboard";
import Agents from "./pages/Agents";
import CreateAgent from "./pages/CreateAgent";
import EditAgent from "./pages/EditAgent";
import Chat from "./pages/Chat";

import KnowledgeBase from "./pages/KnowledgeBase";
import CreateKnowledgeBase from "./pages/CreateKnowledgeBase";
import AddKnowledgeText from "./pages/AddKnowledgeText";
import AddKnowledgeUrl from "./pages/AddKnowledgeUrl";
import AddKnowledgeDocument from "./pages/AddKnowledgeDocument";
import DocumentDetail from "./pages/DocumentDetail";

import Profile from "./pages/Profile";
import ChangePassword from "./pages/ChangePassword";
import CreateOrganization from "./pages/CreateOrganization";
import Organizations from "./pages/Organizations";
import OAuthCallback from "./pages/OAuthCallback";
import Conversations from "./pages/Conversations";
import ConversationDetail from "./pages/ConversationDetail";
import Usage from "./pages/Usage";
import Billing from "./pages/Billing";
import Appearance from "./pages/Appearance";

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/oauth/callback" element={<OAuthCallback />} />

        {/* Protected routes with shared layout */}
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />

          <Route path="/profile" element={<Profile />} />
          <Route path="/change-password" element={<ChangePassword />} />

          <Route
            path="/organizations"
            element={<Organizations />}
          />

          <Route
            path="/organizations/create"
            element={<CreateOrganization />}
          />

          <Route path="/agents" element={<Agents />} />
          <Route path="/agents/create" element={<CreateAgent />} />
          <Route path="/agents/:id/edit" element={<EditAgent />} />
          <Route path="/agents/:id/chat" element={<Chat />} />

          <Route
            path="/agents/:id/knowledge"
            element={<KnowledgeBase />}
          />

          <Route
            path="/agents/:id/knowledge/create"
            element={<CreateKnowledgeBase />}
          />

          <Route
            path="/agents/:id/knowledge/text"
            element={<AddKnowledgeText />}
          />

          <Route
            path="/agents/:id/knowledge/url"
            element={<AddKnowledgeUrl />}
          />

          <Route
            path="/agents/:id/knowledge/document"
            element={<AddKnowledgeDocument />}
          />

          <Route
            path="/documents/:id"
            element={<DocumentDetail />}
          />

          <Route
            path="/conversations"
            element={<Conversations />}
          />

          <Route
            path="/conversations/:id"
            element={<ConversationDetail />}
          />

          <Route path="/usage" element={<Usage />} />
          <Route path="/billing" element={<Billing />} />

          {/* Agent Appearance */}
          <Route
            path="/appearance"
            element={<Appearance />}
          />
        </Route>

        {/* Default route */}
        <Route
          path="/"
          element={<Navigate to="/register" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
