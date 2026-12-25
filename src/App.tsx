import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/PWAComponents';
import { BottomNav } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import {
  DonateNowPage,
  PaymentPage,
  PaymentStatusPage,
  ReceiptPage,
  type DonationDraft,
} from './pages/DonatePages';
import { RecurringDonatePage } from './pages/RecurringDonatePage';
import { ProgramDetailPage, ProgramsListPage } from './pages/ProgramsPage';
import { ReportsPage } from './pages/ReportsPage';
import { MemberCardPage, VerifyCardPage } from './pages/MemberCardPage';
import { LoginPage, OnboardingPage, RegisterPage, SplashView } from './pages/AuthPages';
import {
  AboutPage,
  DonationHistoryPage,
  NotificationsPage,
  ProfilePage,
  SettingsPage,
} from './pages/ProfilePages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import {
  ensureMonthlyObligationNotification,
  fetchAppConfig,
  fetchDisbursements,
  fetchPrograms,
  fetchPublicDonations,
  fetchPublicStats,
  fetchUserDonations,
  fetchUserNotifications,
  fetchUserPlans,
  hasPaidMonthlyObligation,
  initializeOfficialPrograms,
} from './lib/api';
import type {
  AppConfig,
  AppRoute,
  Disbursement,
  Donation,
  DonationPlan,
  PublicDonation,
  PublicStats,
  SOBNotification,
  SOBProgram,
} from './lib/types';

function SOBAppContent() {
  const { firebaseUser, profile, authReady, needsRegistration, logOut, refreshProfile } = useAuth();

  const [route, setRoute] = useState<AppRoute>('beranda');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');

  const [programs, setPrograms] = useState<SOBProgram[]>([]);
  const [stats, setStats] = useState<PublicStats>({
    totalCollected: 0,
    totalDisbursed: 0,
    totalDonors: 0,
    totalBeneficiaries: 0,
    activePrograms: 0,
  });
  const [publicDonations, setPublicDonations] = useState<PublicDonation[]>([]);
  const [disbursements, setDisbursements] = useState<Disbursement[]>([]);
  const [appConfig, setAppConfig] = useState<AppConfig | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);

  const [myDonations, setMyDonations] = useState<Donation[]>([]);
  const [myPlans, setMyPlans] = useState<DonationPlan[]>([]);
  const [notifications, setNotifications] = useState<SOBNotification[]>([]);

  const [selectedProgram, setSelectedProgram] = useState<SOBProgram | null>(null);
  const [donationDraft, setDonationDraft] = useState<DonationDraft | null>(null);
  const [activeDonation, setActiveDonation] = useState<Donation | null>(null);

  // Detect ?verify=<code> QR deep link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('verify');
    if (v) {
      setVerifyCode(v);
      setRoute('verifikasi-kartu');
    }
    const seen = localStorage.getItem('sob_onboarding_seen');
    if (!seen && !v) {
      // Keep Beranda directly accessible (no modal popup blocking first paint matching mockup)
      localStorage.setItem('sob_onboarding_seen', '1');
    }
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [progs, st, pubDon, disb, cfg] = await Promise.all([
        fetchPrograms().catch(() => [] as SOBProgram[]),
        fetchPublicStats().catch(() => ({
          totalCollected: 0,
          totalDisbursed: 0,
          totalDonors: 0,
          totalBeneficiaries: 0,
          activePrograms: 0,
        })),
        fetchPublicDonations().catch(() => [] as PublicDonation[]),
        fetchDisbursements().catch(() => [] as Disbursement[]),
        fetchAppConfig().catch(() => null),
      ]);
      setPrograms(progs);
      setStats(st);
      setPublicDonations(pubDon);
      setDisbursements(disb);
      setAppConfig(cfg);
      setSelectedProgram((prev) =>
        prev ? progs.find((p) => p.id === prev.id) || prev : null
      );
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const loadPrivateData = useCallback(async () => {
    if (!firebaseUser || !profile) {
      setMyDonations([]);
      setMyPlans([]);
      setNotifications([]);
      return;
    }
    const [dons, pls, notifs] = await Promise.all([
      fetchUserDonations(profile.uid).catch(() => [] as Donation[]),
      fetchUserPlans(profile.uid).catch(() => [] as DonationPlan[]),
      fetchUserNotifications(profile.uid).catch(() => [] as SOBNotification[]),
    ]);
    const monthlyNotif = await ensureMonthlyObligationNotification({
      uid: profile.uid,
      existingNotifications: notifs,
      donations: dons,
      plans: pls,
    }).catch(() => null);

    setMyDonations(dons);
    setMyPlans(pls);
    setNotifications(monthlyNotif ? [monthlyNotif, ...notifs] : notifs);
  }, [firebaseUser, profile]);

  useEffect(() => {
    if (authReady) {
      loadPublicData();
    }
  }, [authReady, loadPublicData]);

  useEffect(() => {
    if (authReady && profile) {
      loadPrivateData();
    } else if (authReady && !profile) {
      setMyDonations([]);
      setMyPlans([]);
      setNotifications([]);
    }
  }, [authReady, profile, loadPrivateData]);

  // If user signed in with Google but hasn't finished member registration
  useEffect(() => {
    if (authReady && needsRegistration && route !== 'register' && route !== 'beranda') {
      setRoute('register');
    }
  }, [authReady, needsRegistration, route]);

  const navigate = (nextRoute: AppRoute, program?: SOBProgram) => {
    if (program) setSelectedProgram(program);
    if (
      (nextRoute === 'kartu-anggota' ||
        nextRoute === 'riwayat' ||
        nextRoute === 'pengaturan' ||
        nextRoute === 'notifikasi' ||
        nextRoute === 'admin') &&
      !profile
    ) {
      setRoute(firebaseUser ? 'register' : 'login');
      window.scrollTo({ top: 0 });
      return;
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0 });
  };

  if (!authReady) {
    return <SplashView />;
  }

  if (showOnboarding) {
    return (
      <OnboardingPage
        onFinish={() => {
          localStorage.setItem('sob_onboarding_seen', '1');
          setShowOnboarding(false);
        }}
      />
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const monthlyStatus = profile ? hasPaidMonthlyObligation(myDonations) : 'belum';

  const hideBottomNav = route === 'login' || route === 'register';

  const renderPage = () => {
    switch (route) {
      case 'beranda':
        return (
          <HomePage
            programs={programs}
            stats={stats}
            profile={profile}
            unreadCount={unreadCount}
            monthlyStatus={monthlyStatus}
            loading={loadingPublic}
            onNavigate={navigate}
            onInitTemplates={async () => {
              if (!profile) return;
              await initializeOfficialPrograms(profile);
              await loadPublicData();
            }}
          />
        );
      case 'donasi':
        return (
          <DonateNowPage
            programs={programs}
            selectedProgram={selectedProgram}
            profile={profile}
            onRequireLogin={() => navigate(firebaseUser ? 'register' : 'login')}
            onProceedPayment={(draft) => {
              setDonationDraft(draft);
              navigate('pembayaran');
            }}
            onBack={() => navigate('beranda')}
          />
        );
      case 'pembayaran':
        if (!donationDraft || !profile) {
          return (
            <HomePage
              programs={programs}
              stats={stats}
              profile={profile}
              unreadCount={unreadCount}
              loading={loadingPublic}
              onNavigate={navigate}
              onInitTemplates={async () => {}}
            />
          );
        }
        return (
          <PaymentPage
            draft={donationDraft}
            profile={profile}
            appConfig={appConfig}
            onCreated={async (created) => {
              setActiveDonation(created);
              await loadPrivateData();
              navigate('status-pembayaran');
            }}
            onBack={() => navigate('donasi')}
          />
        );
      case 'status-pembayaran':
        if (!activeDonation) {
          return (
            <DonationHistoryPage
              donations={myDonations}
              onSelect={(d) => {
                setActiveDonation(d);
                navigate('status-pembayaran');
              }}
              onBack={() => navigate('profil')}
            />
          );
        }
        return (
          <PaymentStatusPage
            donation={activeDonation}
            onUpdateLocal={async (updated) => {
              setActiveDonation(updated);
              await loadPrivateData();
            }}
            onNavigate={navigate}
            onOpenReceipt={(d) => {
              setActiveDonation(d);
              navigate('bukti-donasi');
            }}
          />
        );
      case 'bukti-donasi':
        if (!activeDonation) {
          return (
            <DonationHistoryPage
              donations={myDonations}
              onSelect={(d) => {
                setActiveDonation(d);
                navigate('bukti-donasi');
              }}
              onBack={() => navigate('riwayat')}
            />
          );
        }
        return (
          <ReceiptPage
            donation={activeDonation}
            onBack={() => navigate('status-pembayaran')}
          />
        );
      case 'donasi-rutin':
        return (
          <RecurringDonatePage
            programs={programs}
            plans={myPlans}
            profile={profile}
            onRequireLogin={() => navigate(firebaseUser ? 'register' : 'login')}
            onRefreshPlans={loadPrivateData}
            onPayPlanNow={(draft) => {
              setDonationDraft(draft);
              navigate('pembayaran');
            }}
            onBack={() => navigate('beranda')}
          />
        );
      case 'program':
        return (
          <ProgramsListPage
            programs={programs}
            onSelectProgram={(p) => navigate('program-detail', p)}
            onBack={() => navigate('beranda')}
          />
        );
      case 'program-detail':
        if (!selectedProgram) {
          return (
            <ProgramsListPage
              programs={programs}
              onSelectProgram={(p) => navigate('program-detail', p)}
              onBack={() => navigate('beranda')}
            />
          );
        }
        return (
          <ProgramDetailPage
            program={selectedProgram}
            profile={profile}
            onDonate={(p) => navigate('donasi', p)}
            onRefresh={loadPublicData}
            onBack={() => navigate('program')}
          />
        );
      case 'laporan':
        return (
          <ReportsPage
            stats={stats}
            programs={programs}
            publicDonations={publicDonations}
            disbursements={disbursements}
            onBack={() => navigate('beranda')}
          />
        );
      case 'kartu-anggota':
        return profile ? (
          <MemberCardPage
            profile={profile}
            onOpenVerify={() => navigate('verifikasi-kartu')}
            onBack={() => navigate('profil')}
          />
        ) : (
          <LoginPage onSuccess={() => navigate('profil')} onBack={() => navigate('beranda')} />
        );
      case 'verifikasi-kartu':
        return (
          <VerifyCardPage
            initialCode={verifyCode}
            onBack={() => navigate(profile ? 'kartu-anggota' : 'beranda')}
          />
        );
      case 'riwayat':
        return (
          <DonationHistoryPage
            donations={myDonations}
            onSelect={(d) => {
              setActiveDonation(d);
              navigate('status-pembayaran');
            }}
            onBack={() => navigate('profil')}
          />
        );
      case 'notifikasi':
        return (
          <NotificationsPage
            notifications={notifications}
            monthlyStatus={monthlyStatus}
            onPayNow={() => navigate('donasi-rutin')}
            onRefresh={loadPrivateData}
            onBack={() => navigate('beranda')}
          />
        );
      case 'profil':
        return (
          <ProfilePage
            profile={profile}
            onNavigate={navigate}
            onLogOut={async () => {
              await logOut();
              navigate('beranda');
            }}
          />
        );
      case 'pengaturan':
        return profile ? (
          <SettingsPage
            profile={profile}
            onUpdated={refreshProfile}
            onBack={() => navigate('profil')}
          />
        ) : (
          <LoginPage onSuccess={() => navigate('profil')} onBack={() => navigate('beranda')} />
        );
      case 'tentang':
        return <AboutPage appConfig={appConfig} onNavigate={navigate} />;
      case 'login':
        return (
          <LoginPage
            onSuccess={() => navigate('beranda')}
            onBack={() => navigate('beranda')}
          />
        );
      case 'register':
        return (
          <RegisterPage
            onDone={async () => {
              await loadPrivateData();
              navigate('kartu-anggota');
            }}
            onBack={() => navigate('beranda')}
          />
        );
      case 'admin':
        return profile ? (
          <AdminDashboardPage
            profile={profile}
            programs={programs}
            stats={stats}
            appConfig={appConfig}
            onRefreshPublic={loadPublicData}
            onBack={() => navigate('profil')}
          />
        ) : (
          <LoginPage onSuccess={() => navigate('profil')} onBack={() => navigate('beranda')} />
        );
      default:
        return (
          <HomePage
            programs={programs}
            stats={stats}
            profile={profile}
            unreadCount={unreadCount}
            loading={loadingPublic}
            onNavigate={navigate}
            onInitTemplates={async () => {}}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] text-[#0E241C]">
      <OfflineIndicator />
      {renderPage()}
      {!hideBottomNav && <BottomNav currentRoute={route} onNavigate={navigate} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SOBAppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
