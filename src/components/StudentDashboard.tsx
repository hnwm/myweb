import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  GraduationCap,
  Plus,
  Radio,
  Star,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { apiRequest, formatEgp, paymentMethodLabel } from '../api';
import type { StudentDashboardData } from '../types';

interface StudentDashboardProps {
  data: StudentDashboardData;
  token: string;
  onRefresh: () => Promise<void>;
}

export function StudentDashboard({ data, token, onRefresh }: StudentDashboardProps) {
  const { user, report, courses, liveSessions } = data;
  const [copied, setCopied] = useState(false);
  const [busyCourseId, setBusyCourseId] = useState<number | null>(null);
  const [busySessionId, setBusySessionId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const enrolledCourseIds = new Set((report?.enrollments ?? []).map((e) => e.course_id));
  const avgExamPct =
    report && report.examResults.length > 0
      ? Math.round(
          report.examResults.reduce((sum, r) => sum + (r.score / r.max_score) * 100, 0) /
            report.examResults.length
        )
      : 0;

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleEnrollCourse(courseId: number) {
    setError(null);
    setNotice(null);
    setBusyCourseId(courseId);
    try {
      const res = await apiRequest<{ ok: boolean; course_title: string }>(
        '/api/student/enroll',
        {
          method: 'POST',
          body: JSON.stringify({ course_id: courseId }),
        },
        token
      );
      setNotice(`تم تسجيلك بنجاح في: ${res.course_title}`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر التسجيل في الكورس.');
    } finally {
      setBusyCourseId(null);
    }
  }

  async function handleLiveCheckIn(sessionId: number) {
    setError(null);
    setNotice(null);
    setBusySessionId(sessionId);
    try {
      const res = await apiRequest<{ ok: boolean; check_in_time: string }>(
        '/api/student/live-checkin',
        {
          method: 'POST',
          body: JSON.stringify({ session_id: sessionId }),
        },
        token
      );
      setNotice(`تم تسجيل حضورك المباشر بنجاح الساعة ${res.check_in_time}.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الحضور المباشر.');
    } finally {
      setBusySessionId(null);
    }
  }

  const availableCourses = courses.filter((c) => !enrolledCourseIds.has(c.id));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#0B2447] to-[#19376D] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
            <GraduationCap className="w-4 h-4" aria-hidden="true" />
            <span>داش بورد الطالب · i&apos;m a coder</span>
          </div>
          <h1 className="text-2xl font-bold text-white">أهلاً بك يا {report?.student.name || user.full_name}</h1>
          <p className="text-sm text-blue-100/90">
            {report?.student.age_group || 'طالب بالأكاديمية'} · متابعة كورساتك، الحضور المباشر، درجات الامتحانات، وحالة اشتراكاتك.
          </p>
        </div>

        {report?.student.parent_code && (
          <div className="bg-white/10 border border-white/20 rounded-xl p-4 flex items-center justify-between gap-4 shrink-0">
            <div>
              <span className="text-xs text-blue-100/80 block">كود المتابعة الخاص بك (لولي الأمر)</span>
              <span className="text-lg font-extrabold text-sky-300 font-mono-num">{report.student.parent_code}</span>
            </div>
            <button
              type="button"
              onClick={() => copyCode(report.student.parent_code)}
              className="min-h-[42px] px-3.5 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#0B2447] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
            </button>
          </div>
        )}
      </section>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{notice}</div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-blue-100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-blue-900/65 mb-2">
            <span>الكورسات المسجلة</span>
            <BookOpen className="w-4 h-4 text-blue-700" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#0B2447] font-mono-num">{report?.enrollments.length ?? 0}</p>
          <p className="text-xs text-blue-900/60 mt-1">مسارات نشطة</p>
        </div>

        <div className="bg-white border border-blue-100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-blue-900/65 mb-2">
            <span>نسبة الحضور</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-blue-700 font-mono-num">{report?.attendance.attendanceRate ?? 100}%</p>
          <p className="text-xs text-blue-900/60 mt-1 font-mono-num">
            {report?.attendance.presentCount ?? 0} حضور · {report?.attendance.absentCount ?? 0} غياب
          </p>
        </div>

        <div className="bg-white border border-blue-100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-blue-900/65 mb-2">
            <span>متوسط الامتحانات</span>
            <Award className="w-4 h-4 text-sky-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#0B2447] font-mono-num">{avgExamPct}%</p>
          <p className="text-xs text-blue-900/60 mt-1 font-mono-num">{report?.examResults.length ?? 0} اختبارات</p>
        </div>

        <div className="bg-white border border-blue-100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-blue-900/65 mb-2">
            <span>المتبقي للاشتراك</span>
            <CreditCard className="w-4 h-4 text-blue-700" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#0B2447] font-mono-num">
            {formatEgp(report?.financials.remaining ?? 0)}
          </p>
          <p className="text-xs text-emerald-700 mt-1 font-mono-num">
            مدفوع {formatEgp(report?.financials.total_paid ?? 0)}
          </p>
        </div>
      </div>

      {/* Live Sessions Quick Check-in */}
      {liveSessions.length > 0 && (
        <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-sky-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0B2447]">حصص البث المباشر (لايف) وتسجيل الحضور الفوري</h2>
            </div>
            <span className="text-xs text-blue-700 font-semibold font-mono-num">{liveSessions.length} غرف</span>
          </div>
          <div className="divide-y divide-blue-50">
            {liveSessions.map((ses) => (
              <div key={ses.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-blue-700 font-semibold">
                    {ses.course_title} · {ses.live_status === 'live_now' ? 'بث مباشر الآن' : 'مجدولة لايف'}
                  </p>
                  <p className="text-sm font-bold text-[#0B2447] mt-0.5">{ses.title}</p>
                  <p className="text-xs text-blue-900/60 font-mono-num mt-0.5">
                    {ses.session_date} · {ses.start_time} - {ses.end_time}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busySessionId === ses.id}
                    onClick={() => handleLiveCheckIn(ses.id)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {busySessionId === ses.id ? 'جاري التسجيل...' : 'تسجيل حضوري لايف'}
                  </button>
                  {ses.live_url && (
                    <a
                      href={ses.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] px-3.5 py-2 rounded-xl border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <span>دخول الغرفة</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Enrolled Courses + Join Free/New Courses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B2447]">كورساتي المسجلة</h2>
            <span className="text-xs text-blue-900/60 font-mono-num">{report?.enrollments.length ?? 0}</span>
          </div>
          <div className="divide-y divide-blue-50">
            {(report?.enrollments ?? []).map((en) => (
              <div key={en.id} className="px-6 py-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#0B2447]">{en.course_title}</p>
                  <p className="text-xs text-blue-900/65 mt-0.5">
                    {en.instructor} · {en.schedule_text}
                  </p>
                </div>
                <div className="text-left shrink-0 font-mono-num">
                  <p className="text-sm font-bold text-blue-700">
                    {en.agreed_price === 0 ? 'مجاني' : formatEgp(en.agreed_price)}
                  </p>
                  <p className="text-xs text-blue-900/60">{en.sessions_total} سيشن</p>
                </div>
              </div>
            ))}
            {(report?.enrollments.length ?? 0) === 0 && (
              <p className="p-6 text-sm text-blue-900/60 text-center">
                لم تسجل في أي كورس بعد. يمكنك التسجيل في الكورسات المجانية أو المتاحة من القائمة المجاورة.
              </p>
            )}
          </div>
        </section>

        <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B2447]">كورسات متاحة للتسجيل (مجانية ومدفوعة)</h2>
            <span className="text-xs text-blue-900/60 font-mono-num">{availableCourses.length}</span>
          </div>
          <div className="divide-y divide-blue-50 max-h-[340px] overflow-y-auto">
            {availableCourses.map((c) => (
              <div key={c.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0B2447] truncate">{c.title}</p>
                  <p className="text-xs text-blue-900/65 truncate">
                    {c.category} · {c.language_track} · {c.is_free === 1 ? 'مجاني' : formatEgp(c.price_egp)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyCourseId === c.id}
                  onClick={() => handleEnrollCourse(c.id)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-700 hover:text-white text-blue-700 text-xs font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{busyCourseId === c.id ? 'جاري التسجيل...' : c.is_free === 1 ? 'اشترك مجاناً' : 'سجل الآن'}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Attendance + Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B2447]">سجل الحضور والانصراف والغياب</h2>
            <span className="text-xs text-blue-900/60 font-mono-num">{report?.attendance.records.length ?? 0}</span>
          </div>
          <div className="divide-y divide-blue-50">
            {(report?.attendance.records ?? []).map((rec) => (
              <div key={rec.id} className="px-6 py-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0B2447]">
                    {rec.course_title} · سيشن {rec.session_number}
                  </span>
                  <span
                    className={`text-xs font-semibold flex items-center gap-1 ${
                      rec.status === 'present'
                        ? 'text-emerald-700'
                        : rec.status === 'late'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {rec.status === 'present' && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                    {rec.status === 'late' && <Clock className="w-3.5 h-3.5" aria-hidden="true" />}
                    {rec.status === 'absent' && <XCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{rec.status === 'present' ? 'حاضر' : rec.status === 'late' ? 'متأخر' : 'غائب'}</span>
                  </span>
                </div>
                <p className="text-xs text-blue-900/60 font-mono-num">
                  {rec.session_date}
                  {rec.status !== 'absent' && ` · حضور ${rec.check_in_time || rec.start_time} · انصراف ${rec.check_out_time || rec.end_time}`}
                </p>
                {rec.note && <p className="text-xs text-blue-900/75">{rec.note}</p>}
              </div>
            ))}
            {(report?.attendance.records.length ?? 0) === 0 && (
              <p className="p-6 text-sm text-blue-900/60 text-center">لا توجد سجلات حضور مسجلة بعد.</p>
            )}
          </div>
        </section>

        <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B2447]">نتائج الامتحانات وتقييمات المعلم</h2>
            <span className="text-xs text-blue-900/60 font-mono-num">{report?.examResults.length ?? 0}</span>
          </div>
          <div className="divide-y divide-blue-50">
            {(report?.examResults ?? []).map((ex) => {
              const pct = Math.round((ex.score / ex.max_score) * 100);
              return (
                <div key={ex.id} className="px-6 py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#0B2447]">{ex.exam_title}</p>
                      <p className="text-xs text-blue-900/60">
                        {ex.course_title} · <span className="font-mono-num">{ex.exam_date}</span>
                      </p>
                    </div>
                    <div className="text-left shrink-0 font-mono-num">
                      <p className="text-sm font-bold text-blue-700">
                        {ex.score}/{ex.max_score} ({pct}%)
                      </p>
                      <p className="text-xs text-sky-700 flex items-center justify-end gap-1">
                        <Star className="w-3 h-3 fill-sky-500 text-sky-500" aria-hidden="true" />
                        <span>{ex.evaluation_rating}/5</span>
                      </p>
                    </div>
                  </div>
                  {ex.teacher_feedback && (
                    <p className="text-xs text-blue-950 bg-blue-50/70 p-2.5 rounded-lg">{ex.teacher_feedback}</p>
                  )}
                </div>
              );
            })}
            {(report?.examResults.length ?? 0) === 0 && (
              <p className="p-6 text-sm text-blue-900/60 text-center">لم يتم رصد درجات امتحانات لك بعد.</p>
            )}
          </div>
        </section>
      </div>

      {/* Upcoming Sessions + Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0B2447]">السيشنات القادمة</h2>
          </div>
          <div className="divide-y divide-blue-50">
            {(report?.upcomingSessions ?? []).map((ses) => (
              <div key={ses.id} className="px-6 py-3.5 space-y-1">
                <p className="text-sm font-semibold text-[#0B2447]">
                  {ses.course_title} · سيشن {ses.session_number}
                </p>
                <p className="text-xs text-blue-900/75">{ses.title}</p>
                <p className="text-xs text-blue-900/60 font-mono-num">
                  {ses.session_date} · {ses.start_time} - {ses.end_time} · {ses.room_or_link}
                </p>
              </div>
            ))}
            {(report?.upcomingSessions.length ?? 0) === 0 && (
              <p className="p-6 text-sm text-blue-900/60 text-center">لا توجد سيشنات مجدولة حالياً.</p>
            )}
          </div>
        </section>

        <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0B2447]">إيصالات سداد الاشتراكات</h2>
          </div>
          <div className="divide-y divide-blue-50">
            {(report?.payments ?? []).map((pay) => (
              <div key={pay.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#0B2447]">{pay.course_title}</p>
                  <p className="text-xs text-blue-900/60">
                    {paymentMethodLabel(pay.payment_method)} · <span className="font-mono-num">{pay.receipt_no}</span> ·{' '}
                    <span className="font-mono-num">{pay.payment_date}</span>
                  </p>
                </div>
                <span className="text-sm font-bold text-emerald-700 font-mono-num shrink-0">
                  {formatEgp(pay.amount_egp)}
                </span>
              </div>
            ))}
            {(report?.payments.length ?? 0) === 0 && (
              <p className="p-6 text-sm text-blue-900/60 text-center">لا توجد إيصالات سداد مسجلة حتى الآن.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
