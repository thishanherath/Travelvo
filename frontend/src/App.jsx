import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Layout from './components/Layout';
import Home from './pages/Home';
import { PageLoader } from './components/ui';
import { useAuth } from './context/AppProviders';

const Explore = lazy(() => import('./pages/Explore'));
const DestinationDetail = lazy(() => import('./pages/DestinationDetail'));
const MapPage = lazy(() => import('./pages/MapPage'));
const Planner = lazy(() => import('./pages/Planner'));
const TripDetail = lazy(() => import('./pages/TripDetail'));
const Stories = lazy(() => import('./pages/Stories'));
const ArticleDetail = lazy(() => import('./pages/Stories').then((m) => ({ default: m.ArticleDetail })));
const Profile = lazy(() => import('./pages/Profile'));
const InfoPage = lazy(() => import('./pages/InfoPage'));
const NotFound = lazy(() => import('./pages/InfoPage').then((m) => ({ default: m.NotFound })));
const Login = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Register })));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const AdminDestinations = lazy(() => import('./pages/admin/AdminDestinations'));
const AdminDestinationEditor = lazy(() => import('./pages/admin/AdminDestinationEditor'));
const AdminReviews = lazy(() => import('./pages/admin/AdminReviews'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminArticles = lazy(() => import('./pages/admin/AdminArticles'));
const AdminTaxonomy = lazy(() => import('./pages/admin/AdminTaxonomy'));

function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-screen bg-ivory pt-24 dark:bg-night"><PageLoader label="Checking your session…" /></div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return children;
}

function AdminProtected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-screen bg-ivory pt-24 dark:bg-night"><PageLoader label="Checking admin access…" /></div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function SuspensePage({ children, admin = false }) {
  return <Suspense fallback={<div className={admin ? 'min-h-[50vh]' : 'min-h-[70vh] pt-24'}><PageLoader /></div>}>{children}</Suspense>;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="explore" element={<SuspensePage><Explore /></SuspensePage>} />
          <Route path="destinations" element={<SuspensePage><Explore curated /></SuspensePage>} />
          <Route path="destinations/:slug" element={<SuspensePage><DestinationDetail /></SuspensePage>} />
          <Route path="map" element={<SuspensePage><MapPage /></SuspensePage>} />
          <Route path="stories" element={<SuspensePage><Stories /></SuspensePage>} />
          <Route path="stories/:slug" element={<SuspensePage><ArticleDetail /></SuspensePage>} />
          <Route path="planner" element={<Protected><SuspensePage><Planner /></SuspensePage></Protected>} />
          <Route path="trips/:id" element={<Protected><SuspensePage><TripDetail /></SuspensePage></Protected>} />
          <Route path="profile" element={<Protected><SuspensePage><Profile /></SuspensePage></Protected>} />
          <Route path="about" element={<SuspensePage><InfoPage type="about" /></SuspensePage>} />
          <Route path="contact" element={<SuspensePage><InfoPage type="contact" /></SuspensePage>} />
          <Route path="privacy" element={<SuspensePage><InfoPage type="privacy" /></SuspensePage>} />
          <Route path="terms" element={<SuspensePage><InfoPage type="terms" /></SuspensePage>} />
          <Route path="*" element={<SuspensePage><NotFound /></SuspensePage>} />
        </Route>

        <Route path="/login" element={<SuspensePage><Login /></SuspensePage>} />
        <Route path="/register" element={<SuspensePage><Register /></SuspensePage>} />

        <Route path="/admin" element={<AdminProtected><SuspensePage admin><AdminLayout /></SuspensePage></AdminProtected>}>
          <Route index element={<SuspensePage admin><AdminOverview /></SuspensePage>} />
          <Route path="destinations" element={<SuspensePage admin><AdminDestinations /></SuspensePage>} />
          <Route path="destinations/new" element={<SuspensePage admin><AdminDestinationEditor /></SuspensePage>} />
          <Route path="destinations/:id/edit" element={<SuspensePage admin><AdminDestinationEditor /></SuspensePage>} />
          <Route path="reviews" element={<SuspensePage admin><AdminReviews /></SuspensePage>} />
          <Route path="users" element={<SuspensePage admin><AdminUsers /></SuspensePage>} />
          <Route path="articles" element={<SuspensePage admin><AdminArticles /></SuspensePage>} />
          <Route path="taxonomy" element={<SuspensePage admin><AdminTaxonomy /></SuspensePage>} />
        </Route>
      </Routes>
    </MotionConfig>
  );
}
