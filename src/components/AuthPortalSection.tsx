import { BookOpen, GraduationCap, KeyRound, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '../api';
import type { AuthStatus, AuthUser, Course } from '../types';
import { AdminAuthGate } from './AdminAuthGate';

interface AuthPortalSectionProps {
  authStatus: AuthStatus;
  freeCourses: Course[];
  onAccountAuthenticated: (token: string, user: AuthUser) => void;
  onAdminAuthenticated: (token: string) => void;
  initialMode?: 'register' | 'login' | 'admin';
  initialRole?: 'student' | 'teacher' | 'parent';
}

export function AuthPortalSection({
  authStatus,
  freeCourses,
  onAccountAuthenticated,
  onAdminAuthenticated,
  initialMode = 'register',
  initialRole = 'student',
}: AuthPortalSectionProps) {
  const [mode, setMode] = useState<'register' | 'login' | 'admin'>(initialMode);
  const [role, setRole] = useState<'student' | 'teacher' | 'parent'>(initialRole);

  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [ageGroup, setAgeGroup] = useState('16 سنة · ثانوي');
  const [parentPhone, setParentPhone] = useState('');
  const [parentCode, setParentCode] = useState('');
  const [specialty, setSpecialty] = useState('برمجة بايثون ومنهج ICT');
  const [childCodeOrPhone, setChildCodeOrPhone] = useState('');
  const [selectedFreeCourseId, setSelectedFreeCourseId] = useState(freeCourses[0] ? String(freeCourses[0].id) : '');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser }>('/api/accounts/register', {
        method: 'POST',
        body: JSON.stringify({
          role,
          full_name: fullName,
          identifier,
          password,
          phone: identifier,
          age_group: role === 'student' ? ageGroup : undefined,
          parent_phone: role === 'student' ? parentPhone : role === 'parent' ? identifier : undefined,
          parent_code: role === 'student' ? parentCode : undefined,
          specialty: role === 'teacher' ? specialty : undefined,
          child_code_or_phone: role === 'parent' ? childCodeOrPhone : undefined,
          course_id: role === 'student' && selectedFreeCourseId ? Number(selectedFreeCourseId) : undefined,
        }),
      });
      onAccountAuthenticated(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الحساب الجديد.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser }>('/api/accounts/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier,
          password,
        }),
      });
      onAccountAuthenticated(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'بيانات الدخول غير صحيحة.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#0B2447] to-[#19376D] text-white rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-white">حسابات منصة i&apos;m a coder ولوحات المتابعة</h1>
          <p className="text-sm text-blue-100/90 leading-relaxed max-w-2xl">
            أنشئ حساباً جديداً أو سجل الدخول كطالب أو معلم أو ولي أمر للوصول مباشرة إلى لوحة التحكم الخاصة بك، أو افتح لوحة الإدارة.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-2 max-w-xl bg-white/10 p-1.5 rounded-xl border border-white/15">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-sky-400 text-[#0B2447]' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>تسجيل جديد</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-sky-400 text-[#0B2447]' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>تسجيل الدخول</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError(null);
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'admin' ? 'bg-sky-400 text-[#0B2447]' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>دخول الأدمن</span>
          </button>
        </div>
      </section>

      {mode === 'admin' ? (
        <AdminAuthGate
          authStatus={authStatus}
          onAuthenticated={onAdminAuthenticated}
          title="تسجيل دخول داش بورد الأدمن"
          description="لوحة الإدارة الكاملة لإدارة الكورسات، الطلبة، الاشتراكات، الحضور، والامتحانات."
        />
      ) : mode === 'register' ? (
        <section className="bg-white border border-blue-100 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B2447]">1. اختر نوع الحساب</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'student' as const,
                  title: 'حساب طالب',
                  subtitle: 'متابعة الكورسات، الحضور لايف، الدرجات والاشتراكات',
                  icon: GraduationCap,
                },
                {
                  id: 'teacher' as const,
                  title: 'حساب معلم',
                  subtitle: 'إدارة السيشنات، البث المباشر، التحضير ورصد الدرجات',
                  icon: BookOpen,
                },
                {
                  id: 'parent' as const,
                  title: 'حساب ولي أمر',
                  subtitle: 'متابعة الأبناء، الحضور والغياب، التقييمات والمدفوعات',
                  icon: UserCheck,
                },
              ].map((item) => {
                const Icon = item.icon;
                const active = role === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`min-h-[84px] p-4 rounded-xl border text-right transition-colors flex items-start gap-3 cursor-pointer ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-blue-50/50 text-[#0B2447] border-blue-100 hover:bg-blue-50'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-white/15 text-white' : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{item.title}</p>
                      <p className={`text-xs mt-1 leading-relaxed ${active ? 'text-blue-100' : 'text-blue-900/65'}`}>
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

          <form onSubmit={handleRegister} className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B2447]">2. بيانات الحساب الجديد</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">الاسم الكامل</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={role === 'teacher' ? 'مثال: م. حسام مصطفى' : 'الاسم الثلاثي'}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">رقم الهاتف أو البريد الإلكتروني (لتسجيل الدخول)</label>
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="010... أو name@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm font-mono-num bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">كلمة المرور</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="4 أحرف أو أرقام على الأقل"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm bg-white"
                />
              </div>

              {role === 'student' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">المرحلة الدراسية / العمر</label>
                    <input
                      value={ageGroup}
                      onChange={(e) => setAgeGroup(e.target.value)}
                      placeholder="مثال: الصف الأول الثانوي · بكالوريا"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">هاتف ولي الأمر (اختياري)</label>
                    <input
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="010..."
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm font-mono-num bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">كود متابعة سابق (إن وجد)</label>
                    <input
                      value={parentCode}
                      onChange={(e) => setParentCode(e.target.value)}
                      placeholder="مثال: PAR-101 لربط ملفك الحالي"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm font-mono-num bg-white"
                    />
                  </div>
                  {freeCourses.length > 0 && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">
                        تسجيل مباشر في كورس مجاني تعريفي (اختياري)
                      </label>
                      <select
                        value={selectedFreeCourseId}
                        onChange={(e) => setSelectedFreeCourseId(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm bg-white"
                      >
                        <option value="">بدون تسجيل كورس الآن</option>
                        {freeCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} ({c.language_track})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              {role === 'teacher' && (
                <div>
                  <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">التخصص التدريسي</label>
                  <input
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="مثال: منهج ICT · بايثون · تطوير ويب"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm bg-white"
                  />
                </div>
              )}

              {role === 'parent' && (
                <div>
                  <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">
                    كود متابعة الابن أو رقم هاتفه (لربط الحساب فوراً)
                  </label>
                  <input
                    value={childCodeOrPhone}
                    onChange={(e) => setChildCodeOrPhone(e.target.value)}
                    placeholder="مثال: PAR-101 أو 01012345601"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm font-mono-num bg-white"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>
                {loading
                  ? 'جاري إنشاء الحساب...'
                  : role === 'student'
                  ? 'إنشاء حساب طالب وفتح الداش بورد'
                  : role === 'teacher'
                  ? 'إنشاء حساب معلم وفتح الداش بورد'
                  : 'إنشاء حساب ولي أمر وفتح الداش بورد'}
              </span>
            </button>
          </form>
        </section>
      ) : (
        <section className="bg-white border border-blue-100 rounded-2xl p-6 sm:p-8 max-w-xl mx-auto space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#0B2447]">تسجيل الدخول لحسابك</h2>
            <p className="text-xs text-blue-900/65">
              أدخل الهاتف أو البريد الإلكتروني المسجل وكلمة المرور للوصول إلى داش بورد الطالب أو المعلم أو ولي الأمر.
            </p>
          </div>

          {error && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">الهاتف أو البريد الإلكتروني</label>
              <input
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="010... أو name@example.com"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm font-mono-num bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2447] mb-1.5">كلمة المرور</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 text-sm bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? 'جاري الدخول...' : 'دخول إلى لوحة التحكم'}</span>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
