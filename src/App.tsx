import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell, RequireAuth } from "./components/Shell";
import { AudienceWindow } from "./pages/Audience";
import { Landing } from "./pages/Landing";
import { Login, Register } from "./pages/Auth";
import { Home, Presentations, Sessions } from "./pages/Library";
import { NewPresentation } from "./pages/NewPresentation";
import { Presenter } from "./pages/Presenter";
import { Sections } from "./pages/Sections";
import { Review } from "./pages/Review";
import { SessionSummary } from "./pages/SessionSummary";
import { Settings } from "./pages/Settings";
import { SpeechLab } from "./pages/SpeechLab";
import { useStore } from "./lib/store";

/** Signed-in users get the app. Visitors see the landing page at "/" and are sent to sign in anywhere else. */
function SignedInOrLanding() {
  const { user } = useStore();
  const { pathname } = useLocation();
  if (!user) return pathname === "/" ? <Landing /> : <Navigate to="/login" replace />;
  return <AppShell />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      {/* The presentation window shows slides only, so it sits outside the signed-in shell. */}
      <Route path="/window/:id" element={<AudienceWindow />} />

      <Route element={<SignedInOrLanding />}>
        <Route index element={<Home />} />
        <Route path="presentations" element={<Presentations />} />
        <Route path="sessions" element={<Sessions />} />
        <Route path="sessions/:id" element={<SessionSummary />} />
        <Route path="settings" element={<Settings />} />
        <Route path="lab/speech" element={<SpeechLab />} />
      </Route>

      <Route path="/new" element={<RequireAuth><NewPresentation /></RequireAuth>} />
      <Route path="/p/:id" element={<RequireAuth><Review /></RequireAuth>} />
      <Route path="/p/:id/live" element={<RequireAuth><Presenter /></RequireAuth>} />
      <Route path="/p/:id/sections" element={<RequireAuth><Sections /></RequireAuth>} />
      <Route path="*" element={<div className="grid h-full place-items-center text-sm text-muted">Page not found.</div>} />
    </Routes>
  );
}
