import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FaqAndRequestSection } from './components/FaqAndRequestSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { FormulaAndPyqSpotlight } from './components/FormulaAndPyqSpotlight';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InsightsSection } from './components/InsightsSection';
import { MaterialLibrarySection } from './components/MaterialLibrarySection';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PreviousYearPapersSection } from './components/PreviousYearPapersSection';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CatalogProvider, useCatalog } from './context/CatalogContext';
import { ThemeProvider } from './context/ThemeContext';
import { ELECTROSTATICS_ROUTE } from './data/electrostaticsData';
import { JEE_MATERIALS } from './data/jeeMaterialsData';
import {
  findPyqSessionPage,
  PYQ_SESSION_PAGES,
  PyqSessionPageConfig,
} from './data/pyqSessionPages';
import { ensureGtagLoaded, getMeasurementId, trackGa4Event } from './services/ga4';

const AdminPanelPage = lazy(() =>
  import('./components/AdminPanelPage').then((m) => ({ default: m.AdminPanelPage })),
);
const ElectrostaticsGuidePage = lazy(() =>
  import('./components/ElectrostaticsGuidePage').then((m) => ({
    default: m.ElectrostaticsGuidePage,
  })),
);
const PyqSessionLandingPage = lazy(() =>
  import('./components/PyqSessionLandingPage').then((m) => ({
    default: m.PyqSessionLandingPage,
  })),
);
const MaterialDownloadPage = lazy(() =>
  import('./components/MaterialDownloadPage').then((m) => ({ default: m.MaterialDownloadPage })),
);
const StudentSignUpPage = lazy(() =>
  import('./components/StudentSignUpPage').then((m) => ({ default: m.StudentSignUpPage })),
);
const AboutPage = lazy(() =>
  import('./components/SiteInfoPages').then((m) => ({ default: m.AboutPage })),
);
const EditorialPolicyPage = lazy(() =>
  import('./components/SiteInfoPages').then((m) => ({ default: m.EditorialPolicyPage })),
);
const ContactPage = lazy(() =>
  import('./components/SiteInfoPages').then((m) => ({ default: m.ContactPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import('./components/SiteInfoPages').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazy(() =>
  import('./components/SiteInfoPages').then((m) => ({ default: m.TermsPage })),
);
const DisclaimerPage = lazy(() =>
  import('./components/SiteInfoPages').then((m) => ({ default: m.DisclaimerPage })),
);
const StudentLockerDrawer = lazy(() =>
  import('./components/StudentLockerDrawer').then((m) => ({ default: m.StudentLockerDrawer })),
);
const SeoAnalyticsInspector = lazy(() =>
  import('./components/SeoAnalyticsInspector').then((m) => ({
    default: m.SeoAnalyticsInspector,
  })),
);
import {
  syncCanonicalUrl,
  updateAboutSeoContext,
  updateAdminSeoContext,
  updateContactSeoContext,
  updateDisclaimerSeoContext,
  updateDocumentSeoContext,
  updateDownloadPageSeoContext,
  updateEditorialPolicySeoContext,
  updateElectrostaticsGuideSeoContext,
  updatePrivacySeoContext,
  updatePyqSessionSeoContext,
  updateSignupSeoContext,
  updateTermsSeoContext,
} from './services/seoHead';
import { MaterialTypeFilter, StudyMaterial, SubjectFilter } from './types';
import { isBlogspotRuntimeHost } from './utils/apiUrl';
import { isStudentAccountComplete } from './utils/studentAuth';

export type AppRoute =
  | 'home'
  | 'electrostatics'
  | 'pyq-session'
  | 'signup'
  | 'download'
  | 'admin'
  | 'about'
  | 'editorial'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'disclaimer';

interface ParsedLocation {
  route: AppRoute;
  material?: StudyMaterial;
  requestedSlug?: string;
  pyqSession?: PyqSessionPageConfig;
}

function resolveRouteFromLocation(
  finder: (slugOrId: string | null | undefined) => StudyMaterial | undefined,
): ParsedLocation {
  if (typeof window === 'undefined') return { route: 'home' };
  const normalized = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const view = (params.get('view') || '').trim().toLowerCase();

  if (view === 'admin' || normalized === '/admin') {
    return { route: 'admin' };
  }
  if (view === 'about' || normalized === '/about') {
    return { route: 'about' };
  }
  if (view === 'editorial-policy' || view === 'editorial' || normalized === '/editorial-policy') {
    return { route: 'editorial' };
  }
  if (view === 'contact' || normalized === '/contact') {
    return { route: 'contact' };
  }
  if (
    view === 'privacy-policy' ||
    view === 'privacy' ||
    normalized === '/privacy-policy' ||
    normalized === '/privacy'
  ) {
    return { route: 'privacy' };
  }
  if (view === 'terms' || normalized === '/terms') {
    return { route: 'terms' };
  }
  if (view === 'disclaimer' || normalized === '/disclaimer') {
    return { route: 'disclaimer' };
  }
  if (view === 'electrostatics' || normalized === ELECTROSTATICS_ROUTE) {
    return { route: 'electrostatics' };
  }
  if (view.startsWith('pyq-')) {
    const matchedSession = findPyqSessionPage(view);
    if (matchedSession) {
      return { route: 'pyq-session', pyqSession: matchedSession };
    }
  }
  if (normalized.startsWith('/pyq/')) {
    const pyqSlug = decodeURIComponent(normalized.slice('/pyq/'.length));
    const matchedSession = findPyqSessionPage(pyqSlug);
    if (matchedSession) {
      return { route: 'pyq-session', pyqSession: matchedSession };
    }
  }
  if (view === 'signup' || normalized === '/signup') {
    const requestedSlug = params.get('material') || undefined;
    let material = finder(requestedSlug);
    if (!material) {
      try {
        const storedSlug = window.sessionStorage.getItem('jeestudio_pending_material_slug');
        material = finder(storedSlug);
      } catch {
        // Ignore storage error
      }
    }
    return { route: 'signup', material, requestedSlug };
  }
  if (view === 'download' || view === 'material') {
    const slug = params.get('material') || '';
    const material = finder(slug);
    return { route: 'download', material, requestedSlug: slug || undefined };
  }
  if (normalized.startsWith('/materials/')) {
    const slug = decodeURIComponent(normalized.slice('/materials/'.length));
    const material = finder(slug);
    return { route: 'download', material, requestedSlug: slug };
  }
  if (normalized.startsWith('/download/')) {
    const slug = decodeURIComponent(normalized.slice('/download/'.length));
    const material = finder(slug);
    return { route: 'download', material, requestedSlug: slug };
  }
  return { route: 'home' };
}

function buildRouteUrl(
  pathname: string,
  blogspotView?: string,
  extraParams?: Record<string, string | undefined>,
  hash?: string,
): string {
  if (typeof window === 'undefined') return pathname;
  const currentParams = new URLSearchParams(window.location.search);
  const mobileParam = currentParams.get('m');

  if (isBlogspotRuntimeHost()) {
    const nextParams = new URLSearchParams();
    if (mobileParam) nextParams.set('m', mobileParam);
    if (blogspotView) nextParams.set('view', blogspotView);
    if (extraParams) {
      for (const [k, v] of Object.entries(extraParams)) {
        if (v) nextParams.set(k, v);
      }
    }
    const qs = nextParams.toString();
    return `/${qs ? `?${qs}` : ''}${hash ? `#${hash}` : ''}`;
  }

  const nextParams = new URLSearchParams();
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (v) nextParams.set(k, v);
    }
  }
  const qs = nextParams.toString();
  return `${pathname}${qs ? `?${qs}` : ''}${hash ? `#${hash}` : ''}`;
}

function StudioShell() {
  const {
    user,
    studentProfile,
    openSignInModal,
    setReturnHandler,
    setAuthRouteHandler,
    setPostSignupDownloadHandler,
    setPendingMaterialFromRoute,
    setPendingMaterialResolver,
  } = useAuth();
  const { materials, findMaterialBySlugOrId } = useCatalog();

  const initialParsed = resolveRouteFromLocation((slug) =>
    JEE_MATERIALS.find((m) => m.slug === slug || m.id === slug),
  );
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(initialParsed.route);
  const [routeMaterial, setRouteMaterial] = useState<StudyMaterial | undefined>(
    initialParsed.material,
  );
  const [routePyqSession, setRoutePyqSession] = useState<PyqSessionPageConfig | undefined>(
    initialParsed.pyqSession,
  );
  const [requestedSlug, setRequestedSlug] = useState<string | undefined>(
    initialParsed.requestedSlug,
  );
  const [justSignedUpDownload, setJustSignedUpDownload] = useState(false);

  const [selectedType, setSelectedType] = useState<MaterialTypeFilter>('All');
  const [selectedSubject, setSelectedSubject] = useState<SubjectFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMaterial, setActiveMaterial] = useState<StudyMaterial | null>(null);
  const [lockerOpen, setLockerOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const isAccountComplete = isStudentAccountComplete(Boolean(user), studentProfile);

  // Sync dynamic catalog resolver for AuthContext redirects & direct URL loads
  useEffect(() => {
    setPendingMaterialResolver((slugOrId) => findMaterialBySlugOrId(slugOrId));
    return () => setPendingMaterialResolver(null);
  }, [findMaterialBySlugOrId, setPendingMaterialResolver]);

  useEffect(() => {
    if (!requestedSlug) return;
    const matched = findMaterialBySlugOrId(requestedSlug);
    if (matched) {
      setRouteMaterial(matched);
      if (currentRoute === 'download') {
        updateDownloadPageSeoContext(matched);
      } else if (currentRoute === 'signup') {
        setPendingMaterialFromRoute(matched);
        updateSignupSeoContext(matched);
      }
    }
  }, [currentRoute, findMaterialBySlugOrId, materials, requestedSlug, setPendingMaterialFromRoute]);

  const navigateToElectrostatics = useCallback(() => {
    setCurrentRoute('electrostatics');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl(ELECTROSTATICS_ROUTE, 'electrostatics');
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updateElectrostaticsGuideSeoContext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToPyqSession = useCallback((session: PyqSessionPageConfig) => {
    setCurrentRoute('pyq-session');
    setRoutePyqSession(session);
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl(session.routePath, session.blogspotView);
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updatePyqSessionSeoContext(session);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToAdmin = useCallback(() => {
    setCurrentRoute('admin');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl('/admin', 'admin');
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updateAdminSeoContext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToAbout = useCallback(() => {
    setCurrentRoute('about');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl('/about', 'about');
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updateAboutSeoContext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToContact = useCallback(() => {
    setCurrentRoute('contact');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl('/contact', 'contact');
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updateContactSeoContext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToPrivacy = useCallback(() => {
    setCurrentRoute('privacy');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl('/privacy-policy', 'privacy-policy');
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updatePrivacySeoContext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToEditorialPolicy = useCallback(() => {
    setCurrentRoute('editorial');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl('/editorial-policy', 'editorial-policy');
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updateEditorialPolicySeoContext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToTerms = useCallback(() => {
    setCurrentRoute('terms');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl('/terms', 'terms');
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updateTermsSeoContext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToDisclaimer = useCallback(() => {
    setCurrentRoute('disclaimer');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const nextUrl = buildRouteUrl('/disclaimer', 'disclaimer');
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    updateDisclaimerSeoContext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToSignUp = useCallback(
    (material?: StudyMaterial) => {
      setCurrentRoute('signup');
      setRouteMaterial(material);
      setRequestedSlug(material?.slug);
      setJustSignedUpDownload(false);
      if (material) {
        setPendingMaterialFromRoute(material);
      }
      const nextUrl = buildRouteUrl(
        '/signup',
        'signup',
        material ? { material: material.slug } : undefined,
      );
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
      updateSignupSeoContext(material);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      trackGa4Event('page_view', {
        page_title: document.title,
        page_location: window.location.href,
      });
    },
    [setPendingMaterialFromRoute],
  );

  const navigateToDownloadPage = useCallback(
    (material: StudyMaterial, fromSignup = false) => {
      setCurrentRoute('download');
      setRouteMaterial(material);
      setRequestedSlug(material.slug);
      setActiveMaterial(material);
      setJustSignedUpDownload(fromSignup);

      const nextUrl = isBlogspotRuntimeHost()
        ? buildRouteUrl('/', 'material', { material: material.slug })
        : `/materials/${encodeURIComponent(material.slug)}`;
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (currentFull === nextUrl) {
        window.history.replaceState({}, '', nextUrl);
      } else {
        window.history.pushState({}, '', nextUrl);
      }
      updateDownloadPageSeoContext(material);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      trackGa4Event('page_view', {
        page_title: document.title,
        page_location: window.location.href,
      });
    },
    [],
  );

  const openMaterialAccessFlow = useCallback(
    (material: StudyMaterial) => {
      setPendingMaterialFromRoute(material);
      navigateToDownloadPage(material, false);
    },
    [navigateToDownloadPage, setPendingMaterialFromRoute],
  );

  const navigateToHome = useCallback((sectionId?: string) => {
    setCurrentRoute('home');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    const targetHref = buildRouteUrl('/', undefined, undefined, sectionId);
    window.history.pushState({}, '', targetHref);
    updateDocumentSeoContext();
    window.setTimeout(() => {
      if (sectionId) {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
  }, []);

  const navigateToLibrary = useCallback(() => {
    setSelectedType('All');
    setSelectedSubject('All');
    setSearchQuery('');
    navigateToHome('library');
  }, [navigateToHome]);

  const navigateToPreviousYearPapers = useCallback(() => {
    setSelectedType('Previous Year Papers');
    setSelectedSubject('All');
    setSearchQuery('');
    navigateToHome('pyq-archive');
  }, [navigateToHome]);

  const jumpToMaterialCard = useCallback((material: StudyMaterial) => {
    setCurrentRoute('home');
    setRequestedSlug(undefined);
    setJustSignedUpDownload(false);
    setSelectedType('All');
    setSelectedSubject('All');
    setSearchQuery('');
    setActiveMaterial(material);

    const nextUrl = buildRouteUrl(
      '/',
      undefined,
      { material: material.slug },
      `material-card-${material.id}`,
    );
    window.history.replaceState({}, '', nextUrl);

    updateDocumentSeoContext({
      title: `${material.title} — JEESTUDIO PDF`,
      description: material.summary,
      learningResourceName: material.title,
      materialSlug: material.slug,
      materialType: material.materialType,
      authorOrSource: material.authorOrSource,
      examTrack: material.examTrack,
      pageCount: material.pageCount,
      subject: material.subject,
    });

    window.setTimeout(() => {
      const cardEl = document.getElementById(`material-card-${material.id}`);
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 80);
  }, []);

  // Wire auth route & post-signup download callbacks
  useEffect(() => {
    setAuthRouteHandler((_step, material) => {
      navigateToSignUp(material || routeMaterial);
    });
    return () => setAuthRouteHandler(null);
  }, [navigateToSignUp, routeMaterial, setAuthRouteHandler]);

  useEffect(() => {
    setPostSignupDownloadHandler((material) => {
      if (material) {
        navigateToDownloadPage(material, true);
      } else {
        navigateToHome('library');
      }
    });
    return () => setPostSignupDownloadHandler(null);
  }, [navigateToDownloadPage, navigateToHome, setPostSignupDownloadHandler]);

  useEffect(() => {
    setReturnHandler((material) => {
      navigateToDownloadPage(material, true);
    });
    return () => setReturnHandler(null);
  }, [navigateToDownloadPage, setReturnHandler]);

  const findMaterialRef = useRef(findMaterialBySlugOrId);
  findMaterialRef.current = findMaterialBySlugOrId;
  const jumpToMaterialCardRef = useRef(jumpToMaterialCard);
  jumpToMaterialCardRef.current = jumpToMaterialCard;
  const setPendingMaterialRef = useRef(setPendingMaterialFromRoute);
  setPendingMaterialRef.current = setPendingMaterialFromRoute;
  const pendingInitialMaterialSlugRef = useRef<string | null>(null);

  // Initial route & popstate handling (runs once on mount)
  useEffect(() => {
    const measurementId = getMeasurementId();
    const idleWin = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const idleTimer = idleWin.requestIdleCallback
      ? idleWin.requestIdleCallback(() => ensureGtagLoaded(measurementId), { timeout: 2500 })
      : window.setTimeout(() => ensureGtagLoaded(measurementId), 1500);

    const finder = (slug: string | null | undefined) => findMaterialRef.current(slug);
    const initial = resolveRouteFromLocation(finder);
    if (initial.route === 'admin') {
      updateAdminSeoContext();
    } else if (initial.route === 'about') {
      updateAboutSeoContext();
    } else if (initial.route === 'editorial') {
      updateEditorialPolicySeoContext();
    } else if (initial.route === 'contact') {
      updateContactSeoContext();
    } else if (initial.route === 'privacy') {
      updatePrivacySeoContext();
    } else if (initial.route === 'terms') {
      updateTermsSeoContext();
    } else if (initial.route === 'disclaimer') {
      updateDisclaimerSeoContext();
    } else if (initial.route === 'electrostatics') {
      updateElectrostaticsGuideSeoContext();
    } else if (initial.route === 'pyq-session' && initial.pyqSession) {
      updatePyqSessionSeoContext(initial.pyqSession);
    } else if (initial.route === 'signup') {
      if (initial.material) setPendingMaterialRef.current(initial.material);
      updateSignupSeoContext(initial.material);
    } else if (initial.route === 'download' && initial.material) {
      updateDownloadPageSeoContext(initial.material);
    } else {
      syncCanonicalUrl();
    }

    trackGa4Event('page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });

    const params = new URLSearchParams(window.location.search);
    const materialSlug = params.get('material');
    const qParam = params.get('q');

    if (initial.route === 'home' && qParam) {
      setSearchQuery(qParam);
      window.setTimeout(() => {
        document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }

    if (initial.route === 'home' && materialSlug) {
      const matched = finder(materialSlug);
      if (matched) {
        jumpToMaterialCardRef.current(matched);
      } else {
        pendingInitialMaterialSlugRef.current = materialSlug;
      }
    }

    const handlePopState = () => {
      pendingInitialMaterialSlugRef.current = null;
      const parsed = resolveRouteFromLocation((slug) => findMaterialRef.current(slug));
      setCurrentRoute(parsed.route);
      setRouteMaterial(parsed.material);
      setRoutePyqSession(parsed.pyqSession);
      setRequestedSlug(parsed.requestedSlug);
      setJustSignedUpDownload(false);
      if (parsed.route === 'admin') {
        updateAdminSeoContext();
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'about') {
        updateAboutSeoContext();
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'editorial') {
        updateEditorialPolicySeoContext();
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'contact') {
        updateContactSeoContext();
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'privacy') {
        updatePrivacySeoContext();
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'terms') {
        updateTermsSeoContext();
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'disclaimer') {
        updateDisclaimerSeoContext();
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'electrostatics') {
        updateElectrostaticsGuideSeoContext();
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'pyq-session' && parsed.pyqSession) {
        updatePyqSessionSeoContext(parsed.pyqSession);
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'signup') {
        if (parsed.material) setPendingMaterialRef.current(parsed.material);
        updateSignupSeoContext(parsed.material);
        window.scrollTo({ top: 0 });
      } else if (parsed.route === 'download' && parsed.material) {
        updateDownloadPageSeoContext(parsed.material);
        window.scrollTo({ top: 0 });
      } else {
        updateDocumentSeoContext();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (idleWin.cancelIdleCallback) {
        idleWin.cancelIdleCallback(idleTimer);
      } else {
        window.clearTimeout(idleTimer);
      }
    };
  }, []);

  // Resolve deferred ?material=<slug> on home once dynamic catalog materials finish loading
  useEffect(() => {
    const slug = pendingInitialMaterialSlugRef.current;
    if (!slug || currentRoute !== 'home') return;
    const matched = findMaterialBySlugOrId(slug);
    if (matched) {
      pendingInitialMaterialSlugRef.current = null;
      jumpToMaterialCard(matched);
    }
  }, [currentRoute, findMaterialBySlugOrId, jumpToMaterialCard]);

  const handleOpenAccountOrAuth = () => {
    if (isAccountComplete) {
      setLockerOpen(true);
    } else if (currentRoute === 'electrostatics') {
      const pack = findMaterialBySlugOrId('electrostatics-jee-notes');
      openSignInModal(pack ? { type: 'download', material: pack } : undefined);
    } else if (routeMaterial) {
      openSignInModal({ type: 'download', material: routeMaterial });
    } else if (activeMaterial) {
      openSignInModal({ type: 'download', material: activeMaterial });
    } else {
      openSignInModal();
    }
  };

  const handleHeaderSignIn = () => {
    if (currentRoute === 'electrostatics') {
      const pack = findMaterialBySlugOrId('electrostatics-jee-notes');
      openSignInModal(pack ? { type: 'download', material: pack } : undefined);
    } else if (routeMaterial) {
      openSignInModal({ type: 'download', material: routeMaterial });
    } else if (activeMaterial) {
      openSignInModal({ type: 'download', material: activeMaterial });
    } else {
      openSignInModal();
    }
  };

  const activeDownloadMaterial = routeMaterial || materials[0] || JEE_MATERIALS[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFBF7] dark:bg-[#120F0D] text-[#1C1917] dark:text-[#F5F0EB]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#EA580C] focus:text-white focus:text-xs rounded-lg"
      >
        Skip to main content
      </a>

      <Header
        currentRoute={currentRoute}
        isPyqsActive={
          (currentRoute === 'home' && selectedType === 'Previous Year Papers') ||
          currentRoute === 'pyq-session'
        }
        onNavigateHome={navigateToHome}
        onNavigateLibrary={navigateToLibrary}
        onNavigateElectrostatics={navigateToElectrostatics}
        onNavigatePyqs={navigateToPreviousYearPapers}
        onNavigateAdmin={navigateToAdmin}
        onOpenAccount={() => setLockerOpen(true)}
        onOpenSignIn={handleHeaderSignIn}
      />

      <main id="main-content" className="flex-1">
        {currentRoute === 'home' ? (
          <>
            <HeroSection
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onQuickSelectType={setSelectedType}
              onQuickSelectSubject={setSelectedSubject}
              onOpenElectrostaticsGuide={navigateToElectrostatics}
            />
            <FormulaAndPyqSpotlight
              onOpenDownloadPage={openMaterialAccessFlow}
              onOpenGuideRoute={(route) => {
                if (route === ELECTROSTATICS_ROUTE) {
                  navigateToElectrostatics();
                }
              }}
              onJumpToMaterial={jumpToMaterialCard}
            />
            <PreviousYearPapersSection
              onOpenDownloadPage={openMaterialAccessFlow}
              onOpenPyqSession={navigateToPyqSession}
            />
            <MaterialLibrarySection
              selectedType={selectedType}
              onSelectType={setSelectedType}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenGuideRoute={(route) => {
                if (route === ELECTROSTATICS_ROUTE) {
                  navigateToElectrostatics();
                }
              }}
              onOpenDownloadPage={openMaterialAccessFlow}
            />
            <InsightsSection />
            <FaqSection onJumpToMaterial={jumpToMaterialCard} />
            <FaqAndRequestSection />
          </>
        ) : (
          <Suspense
            fallback={
              <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-16 text-center text-sm text-[#57534E] dark:text-[#B8ACA3]">
                Loading view...
              </div>
            }
          >
            {currentRoute === 'admin' ? (
              <AdminPanelPage
                onNavigateHome={navigateToHome}
                onOpenMaterialPage={(mat) => navigateToDownloadPage(mat, false)}
              />
            ) : currentRoute === 'signup' ? (
              <StudentSignUpPage
                targetMaterial={routeMaterial}
                onNavigateHome={navigateToHome}
              />
            ) : currentRoute === 'download' ? (
              <MaterialDownloadPage
                material={activeDownloadMaterial}
                justSignedUp={justSignedUpDownload}
                onNavigateHome={navigateToHome}
                onOpenDownloadPage={(mat) => openMaterialAccessFlow(mat)}
                onOpenGuideRoute={(route) => {
                  if (route === ELECTROSTATICS_ROUTE) {
                    navigateToElectrostatics();
                  }
                }}
                onOpenAccount={() => setLockerOpen(true)}
              />
            ) : currentRoute === 'about' ? (
              <AboutPage
                onNavigateHome={navigateToHome}
                onNavigateAbout={navigateToAbout}
                onNavigateEditorial={navigateToEditorialPolicy}
                onNavigateContact={navigateToContact}
                onNavigatePrivacy={navigateToPrivacy}
                onNavigateTerms={navigateToTerms}
                onNavigateDisclaimer={navigateToDisclaimer}
                onNavigateElectrostatics={navigateToElectrostatics}
              />
            ) : currentRoute === 'editorial' ? (
              <EditorialPolicyPage
                onNavigateHome={navigateToHome}
                onNavigateAbout={navigateToAbout}
                onNavigateEditorial={navigateToEditorialPolicy}
                onNavigateContact={navigateToContact}
                onNavigatePrivacy={navigateToPrivacy}
                onNavigateTerms={navigateToTerms}
                onNavigateDisclaimer={navigateToDisclaimer}
              />
            ) : currentRoute === 'contact' ? (
              <ContactPage
                onNavigateHome={navigateToHome}
                onNavigateAbout={navigateToAbout}
                onNavigateEditorial={navigateToEditorialPolicy}
                onNavigateContact={navigateToContact}
                onNavigatePrivacy={navigateToPrivacy}
                onNavigateTerms={navigateToTerms}
                onNavigateDisclaimer={navigateToDisclaimer}
              />
            ) : currentRoute === 'privacy' ? (
              <PrivacyPolicyPage
                onNavigateHome={navigateToHome}
                onNavigateAbout={navigateToAbout}
                onNavigateEditorial={navigateToEditorialPolicy}
                onNavigateContact={navigateToContact}
                onNavigatePrivacy={navigateToPrivacy}
                onNavigateTerms={navigateToTerms}
                onNavigateDisclaimer={navigateToDisclaimer}
              />
            ) : currentRoute === 'terms' ? (
              <TermsPage
                onNavigateHome={navigateToHome}
                onNavigateAbout={navigateToAbout}
                onNavigateEditorial={navigateToEditorialPolicy}
                onNavigateContact={navigateToContact}
                onNavigatePrivacy={navigateToPrivacy}
                onNavigateTerms={navigateToTerms}
                onNavigateDisclaimer={navigateToDisclaimer}
              />
            ) : currentRoute === 'disclaimer' ? (
              <DisclaimerPage
                onNavigateHome={navigateToHome}
                onNavigateAbout={navigateToAbout}
                onNavigateEditorial={navigateToEditorialPolicy}
                onNavigateContact={navigateToContact}
                onNavigatePrivacy={navigateToPrivacy}
                onNavigateTerms={navigateToTerms}
                onNavigateDisclaimer={navigateToDisclaimer}
              />
            ) : currentRoute === 'pyq-session' ? (
              <PyqSessionLandingPage
                session={routePyqSession || PYQ_SESSION_PAGES[0]}
                onNavigateHome={navigateToHome}
                onOpenDownloadPage={openMaterialAccessFlow}
                onOpenSessionPage={navigateToPyqSession}
              />
            ) : (
              <ElectrostaticsGuidePage
                onNavigateHome={navigateToHome}
                onJumpToMaterial={jumpToMaterialCard}
              />
            )}
          </Suspense>
        )}
      </main>

      <Footer
        onNavigateHome={navigateToHome}
        onNavigateElectrostatics={navigateToElectrostatics}
        onOpenPyqSession={navigateToPyqSession}
        onNavigateAbout={navigateToAbout}
        onNavigateEditorial={navigateToEditorialPolicy}
        onNavigateContact={navigateToContact}
        onNavigatePrivacy={navigateToPrivacy}
        onNavigateTerms={navigateToTerms}
        onNavigateDisclaimer={navigateToDisclaimer}
        onNavigateAdmin={navigateToAdmin}
        onOpenInspector={() => setInspectorOpen(true)}
        onOpenAccountOrAuth={handleOpenAccountOrAuth}
      />

      <MobileBottomNav
        currentRoute={currentRoute}
        onNavigateHome={navigateToHome}
        onNavigateElectrostatics={navigateToElectrostatics}
        onOpenAccountOrAuth={handleOpenAccountOrAuth}
        onOpenSignUp={handleHeaderSignIn}
      />

      {lockerOpen && (
        <Suspense fallback={null}>
          <StudentLockerDrawer
            open={lockerOpen}
            onClose={() => setLockerOpen(false)}
            onJumpToMaterial={jumpToMaterialCard}
          />
        </Suspense>
      )}
      {inspectorOpen && (
        <Suspense fallback={null}>
          <SeoAnalyticsInspector
            open={inspectorOpen}
            onClose={() => setInspectorOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <CatalogProvider>
            <StudioShell />
          </CatalogProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
