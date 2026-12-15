import { Calendar, CheckCircle2, Clock, CreditCard, Link2, Search, Star, UserCheck, XCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest, formatEgp, paymentMethodLabel } from '../api';
import type { ParentDashboardData, ParentReport } from '../types';

const SAMPLE_CODES = [
  { code: 'PAR-101', label: 'PAR-101 (يوسف)' },
  { code: 'PAR-102', label: 'PAR-102 (مريم)' },
  { code: '01012345601', label: '01012345601 (هاتف طالب)' },
];

interface ParentPortalSectionProps {
  parentDashboard?: ParentDashboardData | null;
  token?: string | null;
  onRefresh?: () => Promise<void>;
}

export function ParentPortalSection({ parentDashboard, token, onRefresh }: ParentPortalSectionProps) {
  const [query, setQuery] = useState('');
  const [linkQuery, setLinkQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [linkNotice, setLinkNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lookupReports, setLookupReports] = useState<ParentReport[] | null>(null);

  async function runLookup(searchValue: string) {
    const trimmed = searchValue.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ reports: ParentReport[] }>(
        `/api/parent-lookup?q=${encodeURIComponent(trimmed)}`
      );
      setLookupReports(data.reports);
    } catch (err) {
      setLookupReports(null);
      setError(err instanceof Error ? err.message : 'تعذر العثور على بيانات الطالب.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runLookup(query);
  }

  async function handleLinkChild(e: FormEvent) {
    e.preventDefault();
    if (!token || !linkQuery.trim()) return;
    setLoading(true);
    setError(null);
    setLinkNotice(null);
    try {
      const res = await apiRequest<{ ok: boolean; linked_names: string[] }>(
        '/api/parent/link-child',
        {
          method: 'POST',
          body: JSON.stringify({ query: linkQuery.trim() }),
        },
        token
      );
      setLinkQuery('');
      setLinkNotice(`تم ربط ملف: ${res.linked_names.join('، ')}`);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر ربط الطالب.');
    } finally {
      setLoading(false);
    }
  }

  const reports = parentDashboard ? parentDashboard.reports : lookupReports;

  return (
    <div className="space-y-6">
      {parentDashboard ? (
        <div className="bg-gradient-to-br from-[#0B2447] to-[#19376D] text-white border border-blue-900/40 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>داش بورد ولي الأمر · i&apos;m a coder</span>
            </div>
            <h1 className="text-2xl font-bold text-white">أهلاً بحضرتك، {parentDashboard.user.full_name}</h1>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              تابع من هنا حضور وانصراف أبنائك، سجل الغياب، درجات الامتحانات وتقييمات المعلم، وموقف سداد الاشتراكات.
            </p>
          </div>

          <form onSubmit={handleLinkChild} className="flex flex-col sm:flex-row gap-3 max-w-xl">
            <input
              type="text"
              value={linkQuery}
              onChange={(e) => setLinkQuery(e.target.value)}
              placeholder="ربط ابن آخر عبر كود المتابعة (مثل PAR-101) أو رقم الهاتف"
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-blue-300/30 bg-white text-sm text-[#0B2447] focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#0B2447] text-sm font-bold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Link2 className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? 'جاري الربط...' : 'ربط طالب بالحساب'}</span>
            </button>
          </form>

          {linkNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-400/40 text-sm text-emerald-100">
              {linkNotice}
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-400/40 text-sm text-rose-100">
              {error}
            </div>
          )}

          {parentDashboard.reports.length === 0 && (
            <p className="text-xs text-sky-200">
              لا يوجد أبناء مرتبطون بحسابك حتى الآن. أدخل كود متابعة الابن (مثل PAR-101) أو رقم هاتفه بالأعلى لربطه فوراً.
            </p>
          )}
        </div>
      ) : (
        <div className="bg-gradient-to-br from-[#0B2447] to-[#19376D] text-white border border-blue-900/40 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-2xl font-bold text-white">بوابة الطالب وولي الأمر</h1>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              أدخل كود المتابعة أو رقم هاتف الطالب أو ولي الأمر لمتابعة جدول السيشنات، مواعيد الحضور والانصراف، سجل الغياب، درجات الامتحانات وتقييمات المحاضر، وحالة الاشتراك.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-xl">
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="مثال: PAR-101 أو رقم هاتف الطالب أو ولي الأمر"
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-blue-300/30 bg-white text-sm text-[#0B2447] focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#0B2447] text-sm font-bold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? 'جاري البحث...' : 'عرض ملف الطالب'}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs text-blue-100/80">
            <span>تجربة سريعة:</span>
            {SAMPLE_CODES.map((sample) => (
              <button
                key={sample.code}
                type="button"
                onClick={() => {
                  setQuery(sample.code);
                  void runLookup(sample.code);
                }}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium font-mono-num transition-colors cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-400/40 text-sm text-rose-100">
              {error}
            </div>
          )}
        </div>
      )}

      {reports &&
        reports.map((report) => (
          <div key={report.student.id} className="space-y-6">
            {/* Student Identity + Financial & Attendance Summary */}
            <section className="bg-white border border-blue-100 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-blue-50">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0B2447]">{report.student.name}</h2>
                    <p className="text-xs text-blue-900/65">
                      ولي الأمر: {report.student.parent_name} · {report.student.age_group} · كود المتابعة:{' '}
                      <span className="font-mono-num font-bold text-blue-700">{report.student.parent_code}</span>
                    </p>
                  </div>
                </div>
                <div className="text-xs text-blue-900/60">
                  تاريخ الالتحاق: <span className="font-mono-num text-[#0B2447]">{report.student.join_date}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100">
                  <span className="text-xs text-blue-900/65 block mb-1">نسبة الحضور</span>
                  <span className="text-xl font-bold text-blue-700 font-mono-num">
                    {report.attendance.attendanceRate}%
                  </span>
                  <span className="text-xs text-blue-900/60 block mt-1 font-mono-num">
                    {report.attendance.presentCount} حضور · {report.attendance.absentCount} غياب
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100">
                  <span className="text-xs text-blue-900/65 block mb-1">إجمالي الاشتراك</span>
                  <span className="text-xl font-bold text-[#0B2447] font-mono-num">
                    {formatEgp(report.financials.total_agreed)}
                  </span>
                  <span className="text-xs text-blue-900/60 block mt-1">
                    {report.enrollments.length} كورسات مسجلة
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100">
                  <span className="text-xs text-blue-900/65 block mb-1">المدفوع</span>
                  <span className="text-xl font-bold text-emerald-700 font-mono-num">
                    {formatEgp(report.financials.total_paid)}
                  </span>
                  <span className="text-xs text-blue-900/60 block mt-1 font-mono-num">
                    {report.payments.length} إيصالات سداد
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100">
                  <span className="text-xs text-blue-900/65 block mb-1">المتبقي للسداد</span>
                  <span
                    className={`text-xl font-bold font-mono-num ${
                      report.financials.remaining > 0 ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {formatEgp(report.financials.remaining)}
                  </span>
                  <span className="text-xs text-blue-900/60 block mt-1">
                    {report.financials.remaining === 0 ? 'مسدد بالكامل' : 'مستحق على دفعات'}
                  </span>
                </div>
              </div>

              {report.student.notes && (
                <p className="text-xs text-blue-900/80 pt-2">
                  <span className="font-semibold text-[#0B2447]">ملاحظة الأكاديمية: </span>
                  {report.student.notes}
                </p>
              )}
            </section>

            {/* Attendance & Check-in/Check-out History + Exam Results */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Attendance & Absence */}
              <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#0B2447]">سجل الحضور والانصراف والغياب</h3>
                  <span className="text-xs text-blue-900/60 font-mono-num">
                    {report.attendance.records.length} سجل
                  </span>
                </div>
                <div className="divide-y divide-blue-50">
                  {report.attendance.records.map((rec) => (
                    <div key={rec.id} className="px-6 py-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#0B2447]">
                          {rec.course_title} · سيشن {rec.session_number}
                        </span>
                        <span
                          className={`text-xs font-semibold flex items-center gap-1 shrink-0 ${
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
                          <span>
                            {rec.status === 'present' ? 'حاضر' : rec.status === 'late' ? 'متأخر' : 'غائب'}
                          </span>
                        </span>
                      </div>

                      <div className="text-xs text-blue-900/60 flex flex-wrap items-center gap-2 font-mono-num">
                        <span>{rec.session_date}</span>
                        {rec.status !== 'absent' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>حضور: {rec.check_in_time || rec.start_time}</span>
                            <span aria-hidden="true">·</span>
                            <span>انصراف: {rec.check_out_time || rec.end_time}</span>
                          </>
                        )}
                      </div>

                      {rec.note && <p className="text-xs text-blue-900/75">{rec.note}</p>}
                    </div>
                  ))}
                  {report.attendance.records.length === 0 && (
                    <p className="p-6 text-sm text-blue-900/60 text-center">لا توجد سجلات حضور مسجلة بعد.</p>
                  )}
                </div>
              </section>

              {/* Exams & Teacher Evaluations */}
              <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#0B2447]">نتائج الامتحانات وتقييمات المحاضر</h3>
                  <span className="text-xs text-blue-900/60 font-mono-num">{report.examResults.length} اختبارات</span>
                </div>
                <div className="divide-y divide-blue-50">
                  {report.examResults.map((ex) => {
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
                          <div className="text-left shrink-0">
                            <p className="text-sm font-bold text-blue-700 font-mono-num">
                              {ex.score}/{ex.max_score} ({pct}%)
                            </p>
                            <p className="text-xs text-sky-700 flex items-center justify-end gap-1 font-mono-num">
                              <Star className="w-3 h-3 fill-sky-500 text-sky-500" aria-hidden="true" />
                              <span>{ex.evaluation_rating}/5</span>
                            </p>
                          </div>
                        </div>
                        {ex.teacher_feedback && (
                          <p className="text-xs text-blue-950 bg-blue-50/70 p-2.5 rounded-lg">
                            تقييم المحاضر: {ex.teacher_feedback}
                          </p>
                        )}
                      </div>
                    );
                  })}
                  {report.examResults.length === 0 && (
                    <p className="p-6 text-sm text-blue-900/60 text-center">لم يتم رصد نتائج امتحانات بعد.</p>
                  )}
                </div>
              </section>
            </div>

            {/* Payments + Upcoming Sessions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-blue-50 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <h3 className="text-base font-bold text-[#0B2447]">سجل مدفوعات الاشتراك</h3>
                </div>
                <div className="divide-y divide-blue-50">
                  {report.payments.map((pay) => (
                    <div key={pay.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#0B2447]">{pay.course_title}</p>
                        <p className="text-xs text-blue-900/60">
                          {paymentMethodLabel(pay.payment_method)} ·{' '}
                          <span className="font-mono-num">{pay.receipt_no}</span> ·{' '}
                          <span className="font-mono-num">{pay.payment_date}</span>
                        </p>
                      </div>
                      <span className="text-sm font-bold text-emerald-700 font-mono-num shrink-0">
                        {formatEgp(pay.amount_egp)}
                      </span>
                    </div>
                  ))}
                  {report.payments.length === 0 && (
                    <p className="p-6 text-sm text-blue-900/60 text-center">لا توجد مدفوعات مسجلة حتى الآن.</p>
                  )}
                </div>
              </section>

              <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-blue-50 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <h3 className="text-base font-bold text-[#0B2447]">مواعيد السيشنات القادمة</h3>
                </div>
                <div className="divide-y divide-blue-50">
                  {report.upcomingSessions.map((ses) => (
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
                  {report.upcomingSessions.length === 0 && (
                    <p className="p-6 text-sm text-blue-900/60 text-center">لا توجد سيشنات قادمة مجدولة حالياً.</p>
                  )}
                </div>
              </section>
            </div>
          </div>
        ))}
    </div>
  );
}
