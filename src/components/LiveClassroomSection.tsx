import { Calendar, CheckCircle2, Clock, ExternalLink, Play, Radio, Square, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '../api';
import type { LiveSessionItem } from '../types';

interface LiveClassroomSectionProps {
  liveSessions: LiveSessionItem[];
  isAdmin: boolean;
  token: string | null;
  onRefresh: () => Promise<void>;
}

export function LiveClassroomSection({
  liveSessions,
  isAdmin,
  token,
  onRefresh,
}: LiveClassroomSectionProps) {
  const [selectedSessionId, setSelectedSessionId] = useState<number>(liveSessions[0]?.id ?? 0);
  const [studentQuery, setStudentQuery] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkinResult, setCheckinResult] = useState<{
    student_name: string;
    check_in_time: string;
    live_url: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeSession = liveSessions.find((s) => s.id === selectedSessionId) || liveSessions[0] || null;

  async function handleLiveCheckin(e: FormEvent) {
    e.preventDefault();
    if (!activeSession) return;
    setCheckingIn(true);
    setError(null);
    setCheckinResult(null);

    try {
      const res = await apiRequest<{
        ok: boolean;
        student_name: string;
        check_in_time: string;
        live_url: string;
      }>('/api/public/live-checkin', {
        method: 'POST',
        body: JSON.stringify({
          session_id: activeSession.id,
          query: studentQuery,
        }),
      });
      setCheckinResult(res);
      setStudentQuery('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الحضور اللايف.');
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleToggleLive(sessionId: number, nextStatus: 'live_now' | 'upcoming' | 'ended') {
    if (!token) return;
    try {
      await apiRequest(
        `/api/sessions/${sessionId}/live`,
        {
          method: 'PATCH',
          body: JSON.stringify({ live_status: nextStatus }),
        },
        token
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة البث المباشر.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Live Header */}
      <section className="bg-gradient-to-br from-[#0B2447] via-[#133366] to-[#1D4ED8] text-white rounded-2xl p-6 sm:p-8 space-y-3 border border-blue-900/40">
        <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
          <Radio className="w-4 h-4" aria-hidden="true" />
          <span>غرف الحضور المباشر التفاعلية</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">
          البث المباشر (لايف) للكورسات والدورات التدريبية
        </h1>
        <p className="text-sm text-blue-100/90 max-w-3xl leading-relaxed">
          احضر السيشن المباشر مع المحاضر، وسجل حضورك الفوري بكود الطالب أو رقم الهاتف ليظهر تلقائياً في سجل الحضور والانصراف وبوابة الطالب وولي الأمر.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Sessions List */}
        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0B2447]">جدول البث المباشر المتاح</h2>

          {liveSessions.map((ses) => {
            const isSelected = activeSession?.id === ses.id;
            const isLiveNow = ses.live_status === 'live_now';
            return (
              <article
                key={ses.id}
                className={`bg-white rounded-2xl p-5 space-y-3 border transition-colors ${
                  isSelected ? 'border-blue-600 ring-1 ring-blue-600/20' : 'border-blue-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSessionId(ses.id);
                      setCheckinResult(null);
                      setError(null);
                    }}
                    className="text-right flex-1 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs mb-1.5">
                      <span
                        className={`font-bold flex items-center gap-1 ${
                          isLiveNow
                            ? 'text-rose-700'
                            : ses.live_status === 'upcoming'
                            ? 'text-blue-700'
                            : 'text-slate-500'
                        }`}
                      >
                        <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isLiveNow ? 'مباشر الآن' : ses.live_status === 'upcoming' ? 'مجدول لايف' : 'انتهى البث'}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-blue-900/70">{ses.course_title}</span>
                      {ses.is_free === 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-sky-700">مجاني</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-[#0B2447]">{ses.title}</h3>
                    <div className="text-xs text-blue-900/65 flex flex-wrap items-center gap-2 mt-1.5 font-mono-num">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                        <span>{ses.session_date}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                        <span>
                          {ses.start_time} - {ses.end_time}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                        <span>{ses.attendees_count} حاضر لايف</span>
                      </span>
                    </div>
                  </button>
                </div>

                <div className="pt-3 border-t border-blue-50 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-blue-900/70">
                    المحاضر: {ses.instructor} · {ses.language_track}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSessionId(ses.id);
                        setCheckinResult(null);
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold cursor-pointer"
                    >
                      تسجيل الحضور والانضمام
                    </button>

                    {isAdmin && (
                      <>
                        {ses.live_status !== 'live_now' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleLive(ses.id, 'live_now')}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3" aria-hidden="true" />
                            <span>بدء البث الآن</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleLive(ses.id, 'ended')}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Square className="w-3 h-3" aria-hidden="true" />
                            <span>إنهاء البث</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {liveSessions.length === 0 && (
            <div className="bg-white border border-blue-100 rounded-2xl p-6 text-sm text-blue-900/65 text-center">
              لا توجد جلسات بث مباشر مجدولة حالياً.
            </div>
          )}
        </div>

        {/* Live Attendance Check-In & Room Entry */}
        <div className="lg:col-span-6 bg-white border border-blue-100 rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          {activeSession ? (
            <>
              <div className="space-y-1 pb-4 border-b border-blue-50">
                <span className="text-xs font-bold text-blue-700">غرفة الحضور المباشر</span>
                <h2 className="text-lg font-bold text-[#0B2447]">{activeSession.title}</h2>
                <p className="text-xs text-blue-900/65">
                  {activeSession.course_title} · المحاضر: {activeSession.instructor}
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {error}
                </div>
              )}

              {checkinResult && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0B2447]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    <span>
                      تم تسجيل حضور {checkinResult.student_name} الساعة{' '}
                      <span className="font-mono-num">{checkinResult.check_in_time}</span>
                    </span>
                  </div>
                  {checkinResult.live_url && (
                    <a
                      href={checkinResult.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] w-full px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      <span>دخول قاعة البث المباشر الآن</span>
                    </a>
                  )}
                </div>
              )}

              <form onSubmit={handleLiveCheckin} className="space-y-4">
                <div>
                  <label htmlFor="live-student-query" className="block text-xs font-semibold text-[#0B2447] mb-1.5">
                    كود المتابعة أو رقم هاتف الطالب لتسجيل الحضور اللايف
                  </label>
                  <input
                    id="live-student-query"
                    required
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="مثال: PAR-101 أو 01012345601"
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-blue-900/60">
                  <span>تجربة سريعة:</span>
                  <button
                    type="button"
                    onClick={() => setStudentQuery('PAR-101')}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-mono-num font-semibold cursor-pointer"
                  >
                    PAR-101
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentQuery('01012345601')}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-mono-num font-semibold cursor-pointer"
                  >
                    01012345601
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={checkingIn}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0B2447] hover:bg-[#19376D] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Radio className="w-4 h-4" aria-hidden="true" />
                  <span>{checkingIn ? 'جاري تسجيل الحضور...' : 'تسجيل حضوري لايف وفتح البث'}</span>
                </button>
              </form>

              {activeSession.live_url && (
                <div className="pt-3 border-t border-blue-50 flex items-center justify-between text-xs text-blue-900/65">
                  <span>رابط الغرفة المباشر متاح للمشتركين</span>
                  <a
                    href={activeSession.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 hover:text-blue-800 font-semibold flex items-center gap-1"
                  >
                    <span>فتح رابط البث مباشرة</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-blue-900/65 text-center py-6">اختر جلسة بث مباشر من القائمة لعرض تفاصيل الحضور.</p>
          )}
        </div>
      </div>
    </div>
  );
}
