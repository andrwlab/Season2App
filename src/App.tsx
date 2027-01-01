import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Navigate, Routes, Route, useLocation, useParams } from 'react-router-dom';

// Páginas principales
import ProtectedRoute from './ProtectedRoute';
import Navbar from './Navbar';
import Home from './pages/Home';
import { SeasonProvider } from './hooks/useSeason';
const SeasonThree = lazy(() => import('./season3/SeasonThree'));

const Admin = lazy(() => import('./pages/Admin'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const Matches = lazy(() => import('./pages/Matches'));
const Players = lazy(() => import('./pages/Players'));
const Teams = lazy(() => import('./pages/Teams'));
const Schedule = lazy(() => import('./pages/Schedule'));
const MatchDetail = lazy(() => import('./pages/MatchDetail'));
const AdminMatch = lazy(() => import('./pages/AdminMatch'));
const TeamDetail = lazy(() => import('./pages/TeamDetail'));
const PlayerProfile = lazy(() => import('./pages/PlayerProfile'));
const AdminRosters = lazy(() => import('./pages/AdminRosters'));
const CumulativeStats = lazy(() => import('./pages/CumulativeStats'));

const PilotScorerSurface = lazy(() => import('./pages/PilotScorerSurface'));
const PilotLive = lazy(() => import('./pages/PilotLive'));
const PilotTournament = lazy(() => import('./pages/PilotTournament'));
const PilotPlayerProfile = lazy(() => import('./pages/PilotPlayerProfile'));
const PilotSetup = lazy(() => import('./pages/PilotSetup'));
const PilotAdminHome = lazy(() => import('./pages/PilotAdminHome'));
const SabisVolleyballHub = lazy(() => import('./pages/SabisVolleyballHub'));

const LegacyScorerRedirect = () => {
  const { tournamentId = '', matchId = '' } = useParams();
  return <Navigate to={`/pilot/${tournamentId}/match/${matchId}`} replace />;
};

const LegacySetupRedirect = () => {
  const { tournamentId = '' } = useParams();
  return <Navigate to={`/pilot/${tournamentId}`} replace />;
};

function AppShell() {
  const location = useLocation();
  const isPilotSurface = location.pathname.startsWith('/scorer/') || location.pathname.startsWith('/live/') || location.pathname.startsWith('/pilot') || location.pathname.startsWith('/volleyball');
  const isChampionsSurface = location.pathname.startsWith('/live/');

  useEffect(() => {
    document.documentElement.classList.toggle('champions-page', isChampionsSurface);
    document.body.classList.toggle('champions-page', isChampionsSurface);
    return () => {
      document.documentElement.classList.remove('champions-page');
      document.body.classList.remove('champions-page');
    };
  }, [isChampionsSurface]);

  if (/^\/volleyball\/season-3(?:\/|$)/.test(location.pathname)) {
    return <Suspense fallback={<div className="p-6" role="status">Loading SABIS Volleyball…</div>}>
      <Routes><Route path="/volleyball/season-3/*" element={<SeasonThree />} /></Routes>
    </Suspense>;
  }

  return (
    <SeasonProvider>
      {!isPilotSurface && <Navbar />}
      {isChampionsSurface && <div className="champions-global-curtain" aria-hidden="true" />}
      <Suspense fallback={<div className="p-6 text-muted">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/volleyball" element={<SabisVolleyballHub />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/teams/:id" element={<TeamDetail />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/players" element={<Players />} />
          <Route path="/cumulative" element={<CumulativeStats />} />
          <Route path="/players/:id" element={<PlayerProfile />} />
          <Route path="/matches/:id" element={<MatchDetail />} />
          <Route path="/admin-match/:id" element={<AdminMatch />} />
          <Route path="/admin/rosters" element={<AdminRosters />} />

          {/* Public spectator flow */}
          <Route path="/live/:tournamentId" element={<PilotTournament />} />
          <Route path="/live/:tournamentId/match/:matchId" element={<PilotLive />} />
          <Route path="/live/:tournamentId/player/:playerId" element={<PilotPlayerProfile />} />
          <Route path="/live/:tournamentId/:section" element={<PilotTournament />} />

          {/* Single admin namespace: /pilot */}
          <Route path="/pilot" element={<PilotAdminHome />} />
          <Route path="/pilot/:tournamentId" element={<PilotSetup />} />
          <Route path="/pilot/:tournamentId/match/:matchId" element={<PilotScorerSurface />} />

          {/* Legacy links remain valid and immediately resolve to the clean URLs. */}
          <Route path="/pilot/:tournamentId/setup" element={<LegacySetupRedirect />} />
          <Route path="/scorer/:tournamentId/:matchId" element={<LegacyScorerRedirect />} />

          <Route
            path="/matches"
            element={
              <ProtectedRoute allowedRoles={["admin", "scorekeeper"]}>
                <Matches />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <Admin />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Suspense>
    </SeasonProvider>
  );
}

function App() {
  const baseName =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/Season2App')
      ? '/Season2App'
      : '/';
  return (
    <Router basename={baseName}>
      <AppShell />
    </Router>
  );
}

export default App;
