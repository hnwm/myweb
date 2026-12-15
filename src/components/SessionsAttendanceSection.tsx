import { CalendarPlus, CheckCircle2, Clock, Save, Trash2, Users, X, XCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../api';
import type { AttendanceRecord, Course, EnrollmentItem, SessionItem } from '../types';

interface SessionsAttendanceSectionProps {
  courses: Course[];
  sessions: SessionItem[];
  enrollments: EnrollmentItem[];
  attendance: AttendanceRecord[];
  token: string;
  onRefresh: () => Promise<void>;
}

interface DraftMark {
  student_id: number;
  student_name: string;
  status: 'present' | 'late' | 'absent';
  check_in_time: string;
  check_out_time: string;
  note: string;
}

export function SessionsAttendanceSection({
  courses,
  sessions,
  enrollments,
  attendance,
  token,
  onRefresh,
}: SessionsAttendanceSectionProps) {
  const [tab, setTab] = useState<'rollcall' | 'absences'>('rollcall');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(sessions[0]?.id ?? null);
  const [showAddSession, setShowAddSession] = useState(false);

  const [courseId, setCourseId] = useState<string>(courses[0] ? String(courses[0].id) : '');
  const [sessionNumber, setSessionNumber] = useState('4');
  const [title, setTitle] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('19:00');
  const [roomOrLink, setRoomOrLink] = useState('قاعة A1 · المعمل الرئيسي');
  const [isLive, setIsLive] = useState(false);
  const [liveUrl, setLiveUrl] = useState('https://meet.jit.si/im-a-coder-live-room');

  const [draftMarks, setDraftMarks] = useState<DraftMark[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filteredSessions =
    courseFilter === 'all' ? sessions : sessions.filter((s) => s.course_id === Number(courseFilter));

  const activeSession = sessions.find((s) => s.id === selectedSessionId) || filteredSessions[0] || null;

  useEffect(() => {
    if (!activeSession) {
      setDraftMarks([]);
      return;
    }
    const enrolledInCourse = enrollments.filter((e) => e.course_id === activeSession.course_id);
    const existingForSession = attendance.filter((a) => a.session_id === activeSession.id);

    const rows: DraftMark[] = enrolledInCourse.map((en) => {
      const found = existingForSession.find((a) => a.student_id === en.student_id);
      if (found) {
        return {
          student_id: en.student_id,
          student_name: en.student_name,
          status: found.status,
          check_in_time: found.check_in_time || activeSession.start_time,
          check_out_time: found.check_out_time || activeSession.end_time,
          note: found.note,
        };
      }
      return {
        student_id: en.student_id,
        student_name: en.student_name,
        status: 'present',
        check_in_time: activeSession.start_time,
        check_out_time: activeSession.end_time,
        note: '',
      };
    });
    setDraftMarks(rows);
  }, [activeSession, enrollments, attendance]);

  async function handleAddSession(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await apiRequest<{ id: number }>(
        '/api/sessions',
        {
          method: 'POST',
          body: JSON.stringify({
            course_id: Number(courseId),
            session_number: Number(sessionNumber),
            title,
            session_date: sessionDate,
            start_time: startTime,
            end_time: endTime,
            room_or_link: roomOrLink,
            is_live: isLive,
            live_status: isLive ? 'upcoming' : 'ended',
            live_url: isLive ? liveUrl : '',
          }),
        },
        token
      );
      setTitle('');
      setShowAddSession(false);
      await onRefresh();
      setSelectedSessionId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إضافة السيشن.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAttendance() {
    if (!activeSession) return;
    setError(null);
    setSaveSuccess(null);
    setSaving(true);
    try {
      await apiRequest(
        '/api/attendance/bulk',
        {
          method: 'POST',
          body: JSON.stringify({
            session_id: activeSession.id,
            records: draftMarks,
          }),
        },
        token
      );
      setSaveSuccess('تم حفظ سجل الحضور والانصراف وتحديث نسب الحضور.');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الحضور.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSession(id: number) {
    try {
      await apiRequest(`/api/sessions/${id}`, { method: 'DELETE' }, token);
      if (selectedSessionId === id) setSelectedSessionId(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف السيشن.');
    }
  }

  function updateDraft(studentId: number, patch: Partial<DraftMark>) {
    setDraftMarks((prev) => prev.map((row) => (row.student_id === studentId ? { ...row, ...patch } : row)));
  }

  function markAllPresent() {
    if (!activeSession) return;
    setDraftMarks((prev) =>
      prev.map((row) => ({
        ...row,
        status: 'present',
        check_in_time: row.check_in_time || activeSession.start_time,
        check_out_time: row.check_out_time || activeSession.end_time,
      }))
    );
  }

  const absenceRecords = attendance.filter((a) => a.status === 'absent' || a.status === 'late');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">السيشنات والحضور والانصراف والغياب</h1>
          <p className="text-sm text-slate-500">
            جدولة السيشنات وتسجيل وقت حضور وانصراف كل طالب ورصد حالات الغياب والتأخير
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddSession((prev) => !prev)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          <span>إضافة سيشن جديد</span>
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('rollcall')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'rollcall' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          السيشنات وتسجيل الحضور
        </button>
        <button
          type="button"
          onClick={() => setTab('absences')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'absences' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          سجل الغياب والتأخير ({absenceRecords.length})
        </button>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}
      {saveSuccess && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {saveSuccess}
        </div>
      )}

      {showAddSession && (
        <form onSubmit={handleAddSession} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">جدولة سيشن جديد</h2>
            <button
              type="button"
              onClick={() => setShowAddSession(false)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">الكورس</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">رقم السيشن</label>
              <input
                type="number"
                min={1}
                required
                value={sessionNumber}
                onChange={(e) => setSessionNumber(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">عنوان السيشن</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: بناء واجهات API والتخزين"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">التاريخ</label>
              <input
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">من</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-[44px] px-2 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">إلى</label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full min-h-[44px] px-2 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">القاعة أو رابط الأونلاين</label>
              <input
                required
                value={roomOrLink}
                onChange={(e) => setRoomOrLink(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="md:col-span-2 lg:col-span-3 flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B2447] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isLive}
                  onChange={(e) => setIsLive(e.target.checked)}
                  className="w-4 h-4 accent-blue-700"
                />
                <span>تفعيل كجلسة بث مباشر (حضور لايف)</span>
              </label>

              {isLive && (
                <input
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://meet.jit.si/..."
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-blue-200 text-xs font-mono-num"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddSession(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'جاري الإضافة...' : 'حفظ السيشن'}
            </button>
          </div>
        </form>
      )}

      {tab === 'rollcall' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sessions List */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">قائمة السيشنات</span>
              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white max-w-[180px]"
              >
                <option value="all">كل الكورسات</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
              {filteredSessions.map((ses) => {
                const isSelected = activeSession?.id === ses.id;
                return (
                  <div
                    key={ses.id}
                    className={`p-4 transition-colors flex items-start justify-between gap-3 ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSessionId(ses.id);
                        setSaveSuccess(null);
                      }}
                      className="text-right flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="text-xs text-slate-500 flex items-center gap-2 mb-1">
                        <span className="truncate">{ses.course_title}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            ses.status === 'completed' ? 'text-emerald-700 font-semibold' : 'text-blue-700 font-semibold'
                          }
                        >
                          {ses.status === 'completed' ? 'منتهي' : 'مجدول'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        سيشن {ses.session_number}: {ses.title}
                      </p>
                      <p className="text-xs text-slate-500 font-mono-num mt-1">
                        {ses.session_date} · {ses.start_time} - {ses.end_time}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteSession(ses.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                      aria-label={`حذف سيشن ${ses.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
              {filteredSessions.length === 0 && (
                <p className="p-6 text-sm text-slate-500 text-center">لا توجد سيشنات مسجلة.</p>
              )}
            </div>
          </div>

          {/* Attendance Roll Call Sheet */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {activeSession ? (
              <>
                <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-blue-700 font-semibold">{activeSession.course_title}</p>
                    <h2 className="text-lg font-bold text-slate-900">
                      تحضير سيشن {activeSession.session_number}: {activeSession.title}
                    </h2>
                    <p className="text-xs text-slate-500 font-mono-num mt-0.5">
                      {activeSession.session_date} · {activeSession.start_time} - {activeSession.end_time} ·{' '}
                      {activeSession.room_or_link}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={markAllPresent}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    تعيين الكل حاضر
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {draftMarks.map((mark) => (
                    <div key={mark.student_id} className="p-4 sm:p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                          <span className="text-sm font-bold text-slate-900">{mark.student_name}</span>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft(mark.student_id, {
                                status: 'present',
                                check_in_time: mark.check_in_time || activeSession.start_time,
                                check_out_time: mark.check_out_time || activeSession.end_time,
                              })
                            }
                            className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                              mark.status === 'present'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>حاضر</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateDraft(mark.student_id, {
                                status: 'late',
                                check_in_time: mark.check_in_time || activeSession.start_time,
                                check_out_time: mark.check_out_time || activeSession.end_time,
                              })
                            }
                            className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                              mark.status === 'late'
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>متأخر</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateDraft(mark.student_id, {
                                status: 'absent',
                                check_in_time: '',
                                check_out_time: '',
                              })
                            }
                            className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                              mark.status === 'absent'
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>غائب</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {mark.status !== 'absent' && (
                          <>
                            <div>
                              <label className="block text-[11px] text-slate-500 mb-1">وقت الحضور</label>
                              <input
                                type="time"
                                value={mark.check_in_time}
                                onChange={(e) => updateDraft(mark.student_id, { check_in_time: e.target.value })}
                                className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono-num"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500 mb-1">وقت الانصراف</label>
                              <input
                                type="time"
                                value={mark.check_out_time}
                                onChange={(e) => updateDraft(mark.student_id, { check_out_time: e.target.value })}
                                className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono-num"
                              />
                            </div>
                          </>
                        )}

                        <div className={mark.status === 'absent' ? 'sm:col-span-3' : ''}>
                          <label className="block text-[11px] text-slate-500 mb-1">
                            {mark.status === 'absent' ? 'سبب الغياب أو الملاحظة' : 'ملاحظة'}
                          </label>
                          <input
                            type="text"
                            value={mark.note}
                            onChange={(e) => updateDraft(mark.student_id, { note: e.target.value })}
                            placeholder={mark.status === 'absent' ? 'مثال: غياب بعذر مسبق' : 'ملاحظة سريعة'}
                            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  {draftMarks.length === 0 && (
                    <p className="p-6 text-sm text-slate-500 text-center">لا يوجد طلبة مسجلون في هذا الكورس بعد.</p>
                  )}
                </div>

                {draftMarks.length > 0 && (
                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveAttendance}
                      disabled={saving}
                      className="min-h-[44px] px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      <Save className="w-4 h-4" aria-hidden="true" />
                      <span>{saving ? 'جاري الحفظ...' : 'حفظ الحضور والانصراف'}</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="p-8 text-sm text-slate-500 text-center">اختر سيشن من القائمة لتسجيل الحضور والانصراف.</p>
            )}
          </div>
        </div>
      ) : (
        /* Absences & Lateness Log */
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">سجل حالات الغياب والتأخير للمتابعة</h2>
            <span className="text-xs text-slate-500 font-mono-num">{absenceRecords.length} حالة</span>
          </div>
          <div className="divide-y divide-slate-100">
            {absenceRecords.map((rec) => (
              <div key={rec.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{rec.student_name}</p>
                  <p className="text-xs text-slate-500">
                    {rec.session_title} · <span className="font-mono-num">{rec.session_date}</span>
                  </p>
                  {rec.note && <p className="text-xs text-slate-600 mt-1">السبب: {rec.note}</p>}
                </div>
                <div className="text-xs font-semibold shrink-0">
                  {rec.status === 'absent' ? (
                    <span className="text-rose-700 flex items-center gap-1">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>غائب</span>
                    </span>
                  ) : (
                    <span className="text-amber-700 flex items-center gap-1">
                      <Clock className="w-4 h-4" aria-hidden="true" />
                      <span>متأخر (حضر {rec.check_in_time})</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
            {absenceRecords.length === 0 && (
              <p className="p-8 text-sm text-slate-500 text-center">لا توجد حالات غياب أو تأخير مسجلة.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
