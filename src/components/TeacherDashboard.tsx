import { Award, BookOpen, CalendarCheck, Radio, Users } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '../api';
import type { TeacherDashboardData } from '../types';
import { ExamsEvaluationsSection } from './ExamsEvaluationsSection';
import { SessionsAttendanceSection } from './SessionsAttendanceSection';

interface TeacherDashboardProps {
  data: TeacherDashboardData;
  token: string;
  onRefresh: () => Promise<void>;
}

export function TeacherDashboard({ data, token, onRefresh }: TeacherDashboardProps) {
  const [tab, setTab] = useState<'sessions' | 'exams' | 'live' | 'courses'>('sessions');
  const [busySessionId, setBusySessionId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const teacherName = data.user?.full_name || 'معلم الأكاديمية';
  const assignedCourses = data.courses.filter((c) =>
    data.user?.linked_instructor_name ? c.instructor.includes(data.user.linked_instructor_name) : false
  );

  async function toggleLiveStatus(sessionId: number, liveStatus: 'live_now' | 'upcoming' | 'ended') {
    setError(null);
    setBusySessionId(sessionId);
    try {
      await apiRequest(
        `/api/sessions/${sessionId}/live`,
        {
          method: 'PATCH',
          body: JSON.stringify({ live_status: liveStatus }),
        },
        token
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة البث المباشر.');
    } finally {
      setBusySessionId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#0B2447] to-[#19376D] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>داش بورد المعلم · {data.user?.specialty || 'التدريس والمتابعة'}</span>
          </div>
          <h1 className="text-2xl font-bold text-white">مرحباً، {teacherName}</h1>
          <p className="text-sm text-blue-100/90 max-w-2xl">
            إدارة السيشنات والحصص المباشرة (لايف)، تسجيل حضور وانصراف وغياب الطلبة، إنشاء الامتحانات ورصد الدرجات والتقييمات.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 font-mono-num">
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-center">
            <span className="text-[11px] text-blue-100/80 block">الكورسات</span>
            <span className="text-lg font-extrabold text-sky-300">{data.courses.length}</span>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-center">
            <span className="text-[11px] text-blue-100/80 block">الطلبة</span>
            <span className="text-lg font-extrabold text-white">{data.students.length}</span>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-center">
            <span className="text-[11px] text-blue-100/80 block">السيشنات</span>
            <span className="text-lg font-extrabold text-white">{data.sessions.length}</span>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-center">
            <span className="text-[11px] text-blue-100/80 block">الامتحانات</span>
            <span className="text-lg font-extrabold text-sky-300">{data.exams.length}</span>
          </div>
        </div>
      </section>

      {/* Sub Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-blue-100 p-1.5 rounded-xl w-fit">
        {[
          { id: 'sessions' as const, label: 'السيشنات والحضور والغياب', icon: CalendarCheck },
          { id: 'exams' as const, label: 'الامتحانات والتقييمات', icon: Award },
          { id: 'live' as const, label: 'إدارة البث المباشر (لايف)', icon: Radio },
          { id: 'courses' as const, label: 'الكورسات والمجموعات', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                active ? 'bg-blue-700 text-white' : 'text-[#0B2447] hover:bg-blue-50'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {error && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {tab === 'sessions' && (
        <SessionsAttendanceSection
          courses={data.courses}
          sessions={data.sessions}
          enrollments={data.enrollments}
          attendance={data.attendance}
          token={token}
          onRefresh={onRefresh}
        />
      )}

      {tab === 'exams' && (
        <ExamsEvaluationsSection
          courses={data.courses}
          students={data.students}
          exams={data.exams}
          examResults={data.examResults}
          studentLeaderboard={data.studentLeaderboard}
          token={token}
          onRefresh={onRefresh}
        />
      )}

      {tab === 'live' && (
        <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B2447]">التحكم في غرف البث المباشر (لايف)</h2>
            <span className="text-xs text-blue-700 font-mono-num">{data.liveSessions.length} جلسات</span>
          </div>
          <div className="divide-y divide-blue-50">
            {data.liveSessions.map((ses) => (
              <div key={ses.id} className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-blue-700 font-semibold">
                    {ses.course_title} · {ses.language_track}
                  </p>
                  <p className="text-sm font-bold text-[#0B2447] mt-0.5">{ses.title}</p>
                  <p className="text-xs text-blue-900/60 font-mono-num mt-0.5">
                    {ses.session_date} · {ses.start_time} - {ses.end_time} · الحضور المسجل: {ses.attendees_count}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busySessionId === ses.id}
                    onClick={() => toggleLiveStatus(ses.id, 'live_now')}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      ses.live_status === 'live_now'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    }`}
                  >
                    بث مباشر الآن
                  </button>
                  <button
                    type="button"
                    disabled={busySessionId === ses.id}
                    onClick={() => toggleLiveStatus(ses.id, 'upcoming')}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      ses.live_status === 'upcoming'
                        ? 'bg-blue-700 text-white'
                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    }`}
                  >
                    مجدولة
                  </button>
                  <button
                    type="button"
                    disabled={busySessionId === ses.id}
                    onClick={() => toggleLiveStatus(ses.id, 'ended')}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      ses.live_status === 'ended'
                        ? 'bg-slate-700 text-white'
                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    }`}
                  >
                    إنهاء البث
                  </button>
                </div>
              </div>
            ))}
            {data.liveSessions.length === 0 && (
              <p className="p-6 text-sm text-blue-900/60 text-center">
                يمكنك إضافة جلسة بث مباشر من تبويب &quot;السيشنات والحضور والغياب&quot;.
              </p>
            )}
          </div>
        </section>
      )}

      {tab === 'courses' && (
        <div className="space-y-4">
          {assignedCourses.length > 0 && (
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-sm text-[#0B2447]">
              تم العثور على <span className="font-bold font-mono-num">{assignedCourses.length}</span> كورسات مسندة باسمك، وتظهر جميع كورسات الأكاديمية أدناه للمتابعة.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.courses.map((course) => {
              const mine = data.user?.linked_instructor_name
                ? course.instructor.includes(data.user.linked_instructor_name)
                : false;
              return (
                <article key={course.id} className="bg-white border border-blue-100 rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-blue-700">
                        {course.category} · {course.language_track}
                      </p>
                      <h3 className="text-base font-bold text-[#0B2447] mt-1">{course.title}</h3>
                    </div>
                    {mine && (
                      <span className="text-xs font-bold text-sky-700 shrink-0">مسند لك</span>
                    )}
                  </div>
                  <p className="text-xs text-blue-900/70">المحاضر: {course.instructor} · {course.schedule_text}</p>
                  <div className="pt-3 border-t border-blue-50 flex items-center justify-between text-xs font-mono-num text-[#0B2447]">
                    <span>الطلبة: {course.enrolled_count}</span>
                    <span>الحضور: {course.attendance_rate}%</span>
                    <span>السيشنات: {course.sessions_completed}/{course.sessions_total}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
