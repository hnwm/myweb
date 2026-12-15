import {
  Award,
  BookOpen,
  CalendarCheck,
  Code2,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Radio,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api';
import { AdminAuthGate } from './components/AdminAuthGate';
import { AdminOverviewHub } from './components/AdminOverviewHub';
import { AuthPortalSection } from './components/AuthPortalSection';
import { CoursesSection } from './components/CoursesSection';
import { CurriculaFreeSection } from './components/CurriculaFreeSection';
import { ExamsEvaluationsSection } from './components/ExamsEvaluationsSection';
import { LiveClassroomSection } from './components/LiveClassroomSection';
import { OverviewSection } from './components/OverviewSection';
import { ParentPortalSection } from './components/ParentPortalSection';
import { PaymentsSection } from './components/PaymentsSection';
import { SessionsAttendanceSection } from './components/SessionsAttendanceSection';
import { StudentDashboard } from './components/StudentDashboard';
import { StudentsSection } from './components/StudentsSection';
import { TeacherDashboard } from './components/TeacherDashboard';
import type {
  AdminWorkspaceData,
  AppSection,
  AuthStatus,
  AuthUser,
  HighlightsData,
  ParentDashboardData,
  StudentDashboardData,
  TeacherDashboardData,
  UserRole,
} from './types';

interface NavItem {
  id: AppSection;
  label: string;
  shortLabel: string;
  adminOnly: boolean;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'الرئيسية والتميز', shortLabel: 'الرئيسية', adminOnly: false, icon: LayoutDashboard },
  { id: 'curricula', label: 'ICT وبكالوريا والمجاني', shortLabel: 'المناهج', adminOnly: false, icon: GraduationCap },
  { id: 'live', label: 'البث المباشر (لايف)', shortLabel: 'لايف', adminOnly: false, icon: Radio },
  { id: 'courses', label: 'الكورسات والأسعار', shortLabel: 'الكورسات', adminOnly: false, icon: BookOpen },
  { id: 'parents', label: 'بوابة الطالب وولي الأمر', shortLabel: 'البوابة', adminOnly: false, icon: UserCheck },
  { id: 'students', label: 'الطلبة', shortLabel: 'الطلبة', adminOnly: true, icon: Users },
  { id: 'attendance', label: 'السيشنات والحضور والغياب', shortLabel: 'الحضور', adminOnly: true, icon: CalendarCheck },
  { id: 'payments', label: 'دفع الاشتراكات', shortLabel: 'الاشتراكات', adminOnly: true, icon: CreditCard },
  { id: 'exams', label: 'الامتحانات والتقييمات', shortLabel: 'الامتحانات', adminOnly: true, icon: Award },
];

function roleDashboardLabel(role: UserRole | null): string {
  switch (role) {
    case 'student':
      return 'داش بورد الطالب';
    case 'teacher':
      return 'داش بورد المعلم';
    case 'parent':
      return 'داش بورد ولي الأمر';
    case 'admin':
      return 'داش بورد الأدمن';
    default:
      return 'تسجيل جديد / دخول';
  }
}

export default function App() {
  const [section, setSection] = useState<AppSection>('overview');
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    configured: false,
    envManaged: false,
    authenticated: false,
    role: null,
    user: null,
  });
  const [highlights, setHighlights] = useState<HighlightsData | null>(null);
  const [workspace, setWorkspace] = useState<AdminWorkspaceData | null>(null);
  const [studentDash, setStudentDash] = useState<StudentDashboardData | null>(null);
  const [teacherDash, setTeacherDash] = useState<TeacherDashboardData | null>(null);
  const [parentDash, setParentDash] = useState<ParentDashboardData | null>(null);

  const [authInitialMode, setAuthInitialMode] = useState<'register' | 'login' | 'admin'>('register');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const loadData = useCallback(async (activeToken: string | null) => {
    setError(null);
    try {
      const [statusData, publicData] = await Promise.all([
        apiRequest<AuthStatus>('/api/auth/status', {}, activeToken),
        apiRequest<HighlightsData>('/api/public/highlights'),
      ]);
      setAuthStatus(statusData);
      setHighlights(publicData);

      if (activeToken && statusData.authenticated) {
        if (statusData.role === 'admin') {
          const adminData = await apiRequest<AdminWorkspaceData>('/api/admin/workspace', {}, activeToken);
          setWorkspace(adminData);
          setStudentDash(null);
          setTeacherDash(null);
          setParentDash(null);
        } else if (statusData.role === 'student') {
          const data = await apiRequest<StudentDashboardData>('/api/student/dashboard', {}, activeToken);
          setStudentDash(data);
          setWorkspace(null);
          setTeacherDash(null);
          setParentDash(null);
        } else if (statusData.role === 'teacher') {
          const data = await apiRequest<TeacherDashboardData>('/api/teacher/dashboard', {}, activeToken);
          setTeacherDash(data);
          setWorkspace(null);
          setStudentDash(null);
          setParentDash(null);
        } else if (statusData.role === 'parent') {
          const data = await apiRequest<ParentDashboardData>('/api/parent/dashboard', {}, activeToken);
          setParentDash(data);
          setWorkspace(null);
          setStudentDash(null);
          setTeacherDash(null);
        }
      } else {
        setWorkspace(null);
        setStudentDash(null);
        setTeacherDash(null);
        setParentDash(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات المنصة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(token);
  }, [loadData, token]);

  async function refreshAll() {
    await loadData(token);
  }

  function handleAdminAuthenticated(newToken: string) {
    setToken(newToken);
    if (section === 'auth') {
      setSection('dashboard');
    }
  }

  function handleAccountAuthenticated(newToken: string, user: AuthUser) {
    setToken(newToken);
    setAuthStatus((prev) => ({
      ...prev,
      authenticated: true,
      role: user.role,
      user,
    }));
    setSection('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLogout() {
    setToken(null);
    setWorkspace(null);
    setStudentDash(null);
    setTeacherDash(null);
    setParentDash(null);
    setAuthStatus((prev) => ({ ...prev, authenticated: false, role: null, user: null }));
    if (section === 'dashboard' || NAV_ITEMS.find((i) => i.id === section)?.adminOnly) {
      setSection('overview');
    }
  }

  function navigateTo(next: AppSection) {
    setSection(next);
    setMobileMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openAuth(mode: 'register' | 'login' | 'admin') {
    setAuthInitialMode(mode);
    navigateTo('auth');
  }

  const isAuthenticated = Boolean(token && authStatus.authenticated);
  const isAdmin = Boolean(isAuthenticated && authStatus.role === 'admin');
  const currentRole = isAuthenticated ? authStatus.role : null;

  const activeTitle =
    section === 'auth'
      ? 'تسجيل جديد ودخول الحسابات'
      : section === 'dashboard'
      ? roleDashboardLabel(currentRole)
      : NAV_ITEMS.find((item) => item.id === section)?.label ?? 'الرئيسية والتميز';

  const coursesList = workspace?.courses ?? highlights?.courses ?? [];
  const freeCourses = coursesList.filter((c) => c.is_free === 1 || c.track_type === 'free_intro');

  return (
    <div className="min-h-screen bg-[#F3F8FF] text-[#0B2447] flex flex-col lg:flex-row">
      {/* Desktop Deep Navy Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#0B2447] text-blue-50 border-l border-[#19376D] sticky top-0 h-screen">
        <div className="h-16 px-6 border-b border-[#19376D] flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500 text-white flex items-center justify-center shrink-0">
            <Code2 className="w-4 h-4" aria-hidden="true" />
          </div>
          <span dir="ltr" className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
            i&apos;m a coder
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="القائمة الرئيسية">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer mb-2 ${
                section === 'dashboard'
                  ? 'bg-sky-400 text-[#0B2447]'
                  : 'bg-[#19376D] text-sky-200 hover:bg-blue-600 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{roleDashboardLabel(currentRole)}</span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuth('register')}
              className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer mb-2 ${
                section === 'auth'
                  ? 'bg-sky-400 text-[#0B2447]'
                  : 'bg-[#19376D] text-sky-200 hover:bg-blue-600 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">تسجيل جديد / دخول</span>
              </span>
            </button>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-blue-100/85 hover:bg-[#19376D] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.adminOnly && !isAdmin && (
                  <Lock className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-blue-100' : 'text-blue-300/60'}`} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#19376D] space-y-2">
          {isAuthenticated ? (
            <>
              <div className="px-2 pb-1 text-xs text-blue-200/80 truncate">
                الحساب: <span className="font-bold text-white">{authStatus.user?.full_name}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-400/30 hover:bg-[#19376D] text-blue-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAuth('admin')}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-[#0B2447] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>دخول داش بورد الأدمن</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract (Desktop & Mobile <= 52px on mobile) */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-white/95 backdrop-blur-md border-b border-blue-100 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <span
              dir="ltr"
              className="lg:hidden text-base font-extrabold tracking-tight text-[#0B2447] whitespace-nowrap shrink-0"
            >
              i&apos;m a coder
            </span>
            <span className="hidden lg:inline text-sm font-bold text-[#0B2447] whitespace-nowrap truncate">
              {activeTitle}
            </span>
          </div>

          <nav className="hidden xl:flex items-center gap-6 text-sm font-medium text-blue-900/70">
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={() => navigateTo('curricula')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ICT وبكالوريا والمجاني
            </button>
            <button
              type="button"
              onClick={() => navigateTo('live')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              الحضور لايف
            </button>
            <button
              type="button"
              onClick={() => navigateTo('courses')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              الكورسات
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="min-h-[38px] lg:min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {roleDashboardLabel(currentRole)}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className="min-h-[38px] lg:min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  تسجيل جديد / دخول
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('parents')}
                  className="hidden sm:inline-flex items-center min-h-[38px] lg:min-h-[40px] px-3.5 py-1.5 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-[#0B2447] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  استعلام سريع
                </button>
              </>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-12">
          {loading ? (
            <div className="space-y-4">
              <div className="h-56 rounded-2xl bg-blue-100/70 animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-28 rounded-2xl bg-blue-100/70 animate-pulse" />
                <div className="h-28 rounded-2xl bg-blue-100/70 animate-pulse" />
                <div className="h-28 rounded-2xl bg-blue-100/70 animate-pulse" />
                <div className="h-28 rounded-2xl bg-blue-100/70 animate-pulse" />
              </div>
            </div>
          ) : error && !highlights ? (
            <div className="bg-white border border-rose-200 rounded-2xl p-6 text-center space-y-3">
              <p className="text-sm text-rose-700">{error}</p>
              <button
                type="button"
                onClick={() => void refreshAll()}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0B2447] text-white text-sm font-semibold cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : (
            <>
              {section === 'overview' && highlights && (
                <OverviewSection data={highlights} onNavigate={navigateTo} />
              )}

              {section === 'auth' && (
                <AuthPortalSection
                  authStatus={authStatus}
                  freeCourses={freeCourses}
                  onAccountAuthenticated={handleAccountAuthenticated}
                  onAdminAuthenticated={handleAdminAuthenticated}
                  initialMode={authInitialMode}
                />
              )}

              {section === 'dashboard' && (
                <>
                  {!isAuthenticated ? (
                    <AuthPortalSection
                      authStatus={authStatus}
                      freeCourses={freeCourses}
                      onAccountAuthenticated={handleAccountAuthenticated}
                      onAdminAuthenticated={handleAdminAuthenticated}
                      initialMode="login"
                    />
                  ) : currentRole === 'student' && studentDash ? (
                    <StudentDashboard data={studentDash} token={token!} onRefresh={refreshAll} />
                  ) : currentRole === 'teacher' && teacherDash ? (
                    <TeacherDashboard data={teacherDash} token={token!} onRefresh={refreshAll} />
                  ) : currentRole === 'parent' && parentDash ? (
                    <ParentPortalSection parentDashboard={parentDash} token={token} onRefresh={refreshAll} />
                  ) : currentRole === 'admin' && workspace ? (
                    <AdminOverviewHub workspace={workspace} onNavigate={navigateTo} />
                  ) : (
                    <div className="bg-white border border-blue-100 rounded-2xl p-8 text-center text-sm text-blue-900/70">
                      جاري تحميل لوحة التحكم...
                    </div>
                  )}
                </>
              )}

              {section === 'curricula' && (
                <CurriculaFreeSection
                  courses={coursesList}
                  onNavigate={navigateTo}
                  onRefresh={refreshAll}
                />
              )}

              {section === 'live' && highlights && (
                <LiveClassroomSection
                  liveSessions={highlights.liveSessions || []}
                  isAdmin={isAdmin || currentRole === 'teacher'}
                  token={token}
                  onRefresh={refreshAll}
                />
              )}

              {section === 'courses' && (
                <CoursesSection
                  courses={coursesList}
                  isAdmin={isAdmin}
                  token={token}
                  onRefresh={refreshAll}
                  onRequireAdmin={() => openAuth('admin')}
                />
              )}

              {section === 'parents' && (
                <ParentPortalSection
                  parentDashboard={currentRole === 'parent' ? parentDash : null}
                  token={token}
                  onRefresh={refreshAll}
                />
              )}

              {section === 'students' &&
                (isAdmin && workspace ? (
                  <StudentsSection
                    students={workspace.students}
                    courses={workspace.courses}
                    token={token!}
                    onRefresh={refreshAll}
                  />
                ) : (
                  <AdminAuthGate authStatus={authStatus} onAuthenticated={handleAdminAuthenticated} />
                ))}

              {section === 'attendance' &&
                (isAdmin && workspace ? (
                  <SessionsAttendanceSection
                    courses={workspace.courses}
                    sessions={workspace.sessions}
                    enrollments={workspace.enrollments}
                    attendance={workspace.attendance}
                    token={token!}
                    onRefresh={refreshAll}
                  />
                ) : (
                  <AdminAuthGate
                    authStatus={authStatus}
                    onAuthenticated={handleAdminAuthenticated}
                    title="إدارة السيشنات والحضور والانصراف"
                  />
                ))}

              {section === 'payments' &&
                (isAdmin && workspace ? (
                  <PaymentsSection
                    students={workspace.students}
                    courses={workspace.courses}
                    payments={workspace.payments}
                    financeSummary={workspace.financeSummary}
                    token={token!}
                    onRefresh={refreshAll}
                  />
                ) : (
                  <AdminAuthGate
                    authStatus={authStatus}
                    onAuthenticated={handleAdminAuthenticated}
                    title="إدارة الاشتراكات والمدفوعات"
                  />
                ))}

              {section === 'exams' &&
                (isAdmin && workspace ? (
                  <ExamsEvaluationsSection
                    courses={workspace.courses}
                    students={workspace.students}
                    exams={workspace.exams}
                    examResults={workspace.examResults}
                    studentLeaderboard={workspace.highlights.studentLeaderboard}
                    token={token!}
                    onRefresh={refreshAll}
                  />
                ) : (
                  <AdminAuthGate
                    authStatus={authStatus}
                    onAuthenticated={handleAdminAuthenticated}
                    title="إدارة الامتحانات والتقييمات"
                  />
                ))}
            </>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (<= 64px height) */}
      <nav
        aria-label="التنقل السريع للموبايل"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-blue-100 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {[
            { id: 'overview' as AppSection, label: 'الرئيسية', icon: LayoutDashboard },
            { id: 'curricula' as AppSection, label: 'المناهج', icon: GraduationCap },
            { id: 'live' as AppSection, label: 'لايف', icon: Radio },
            isAuthenticated
              ? { id: 'dashboard' as AppSection, label: 'لوحتي', icon: UserCheck }
              : { id: 'auth' as AppSection, label: 'تسجيل', icon: UserPlus },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateTo(tab.id)}
                className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
                  active ? 'text-blue-700' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              ['courses', 'parents', 'students', 'attendance', 'payments', 'exams'].includes(section)
                ? 'text-blue-700'
                : 'text-slate-500'
            }`}
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">المزيد</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Drawer for All Academy Modules */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#0B2447]/60 backdrop-blur-sm flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 pb-8 space-y-4 max-h-[82vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-blue-200 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-[#0B2447]">أقسام منصة i&apos;m a coder</span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-blue-900/70 hover:bg-blue-50 cursor-pointer"
                aria-label="إغلاق القائمة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => (isAuthenticated ? navigateTo('dashboard') : openAuth('register'))}
                className="min-h-[48px] px-4 py-3 rounded-xl flex items-center justify-between text-sm font-bold bg-[#0B2447] text-white cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{isAuthenticated ? roleDashboardLabel(currentRole) : 'تسجيل جديد / دخول (طالب - معلم - ولي أمر)'}</span>
                </span>
              </button>

              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`min-h-[48px] px-4 py-3 rounded-xl flex items-center justify-between text-sm font-semibold cursor-pointer ${
                      active ? 'bg-blue-700 text-white' : 'bg-blue-50/70 text-[#0B2447] hover:bg-blue-100/70'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.adminOnly && !isAdmin && <Lock className="w-4 h-4 opacity-60" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  handleLogout();
                  setMobileMoreOpen(false);
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-blue-200 text-[#0B2447] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
