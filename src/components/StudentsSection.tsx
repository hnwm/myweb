import { BookPlus, Check, Copy, Search, Trash2, UserPlus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest, formatEgp } from '../api';
import type { Course, StudentItem } from '../types';

interface StudentsSectionProps {
  students: StudentItem[];
  courses: Course[];
  token: string;
  onRefresh: () => Promise<void>;
}

export function StudentsSection({ students, courses, token, onRefresh }: StudentsSectionProps) {
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [enrollTarget, setEnrollTarget] = useState<StudentItem | null>(null);
  const [enrollCourseId, setEnrollCourseId] = useState<string>(courses[0] ? String(courses[0].id) : '');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [ageGroup, setAgeGroup] = useState('16 سنة · ثانوي');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [initialCourseId, setInitialCourseId] = useState<string>(courses[0] ? String(courses[0].id) : '');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = students.filter((st) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      st.name.toLowerCase().includes(q) ||
      st.phone.includes(q) ||
      st.parent_name.toLowerCase().includes(q) ||
      st.parent_phone.includes(q) ||
      st.parent_code.toLowerCase().includes(q)
    );
  });

  async function handleAddStudent(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest(
        '/api/students',
        {
          method: 'POST',
          body: JSON.stringify({
            name,
            phone,
            age_group: ageGroup,
            parent_name: parentName,
            parent_phone: parentPhone,
            course_id: initialCourseId ? Number(initialCourseId) : undefined,
            notes,
          }),
        },
        token
      );
      setName('');
      setPhone('');
      setParentName('');
      setParentPhone('');
      setNotes('');
      setShowAddForm(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الطالب.');
    } finally {
      setSaving(false);
    }
  }

  async function handleEnrollSubmit(e: FormEvent) {
    e.preventDefault();
    if (!enrollTarget || !enrollCourseId) return;
    setError(null);
    setSaving(true);
    try {
      await apiRequest(
        '/api/enrollments',
        {
          method: 'POST',
          body: JSON.stringify({
            student_id: enrollTarget.id,
            course_id: Number(enrollCourseId),
          }),
        },
        token
      );
      setEnrollTarget(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الطالب في الكورس.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await apiRequest(`/api/students/${id}`, { method: 'DELETE' }, token);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف الطالب.');
    }
  }

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">الطلبة وأولياء الأمور</h1>
          <p className="text-sm text-slate-500">
            سجل الطلبة والكورسات المشتركين بها وأكواد متابعة أولياء الأمور والموقف المالي
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowAddForm((prev) => !prev);
          }}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>تسجيل طالب جديد</span>
        </button>
      </div>

      {/* Search bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الطالب أو ولي الأمر أو كود المتابعة..."
          className="w-full min-h-[44px] pr-10 pl-4 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {/* Add Student Form */}
      {showAddForm && (
        <form onSubmit={handleAddStudent} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">تسجيل طالب جديد وربط ولي الأمر</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">اسم الطالب</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="الاسم الثلاثي"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">هاتف الطالب</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010..."
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">المرحلة / العمر</label>
              <input
                required
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">اسم ولي الأمر</label>
              <input
                required
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">هاتف ولي الأمر</label>
              <input
                required
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="010..."
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">التسجيل في كورس</label>
              <select
                value={initialCourseId}
                onChange={(e) => setInitialCourseId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">بدون تسجيل كورس حالياً</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({formatEgp(c.price_egp)})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">ملاحظات</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ملاحظات مستوى الطالب أو مواعيد مفضلة"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ بيانات الطالب'}
            </button>
          </div>
        </form>
      )}

      {/* Quick Enroll Modal Inline */}
      {enrollTarget && (
        <form onSubmit={handleEnrollSubmit} className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              إضافة كورس جديد للطالب: {enrollTarget.name}
            </label>
            <select
              value={enrollCourseId}
              onChange={(e) => setEnrollCourseId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} — {formatEgp(c.price_egp)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              تأكيد التسجيل
            </button>
            <button
              type="button"
              onClick={() => setEnrollTarget(null)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-700 cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* Desktop Table & Mobile Cards */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-4">الطالب</th>
                <th className="py-3.5 px-4">ولي الأمر وكود المتابعة</th>
                <th className="py-3.5 px-4">الكورسات المسجلة</th>
                <th className="py-3.5 px-4">المدفوع / المتبقي</th>
                <th className="py-3.5 px-4 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{st.name}</p>
                    <p className="text-xs text-slate-500">
                      {st.age_group} · <span className="font-mono-num">{st.phone}</span>
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="text-slate-800">{st.parent_name}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-num">{st.parent_phone}</span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => copyCode(st.parent_code)}
                        className="inline-flex items-center gap-1 font-mono-num font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                        title="نسخ كود ولي الأمر"
                      >
                        <span>{st.parent_code}</span>
                        {copiedCode === st.parent_code ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    {st.enrollments.length > 0 ? (
                      <div className="space-y-0.5 text-xs text-slate-700">
                        {st.enrollments.map((en) => (
                          <div key={en.id}>{en.course_title}</div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">غير مسجل بكورسات</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono-num">
                    <div className="text-emerald-700 font-semibold">{formatEgp(st.total_paid)}</div>
                    <div className={`text-xs ${st.balance_due > 0 ? 'text-amber-700' : 'text-slate-400'}`}>
                      {st.balance_due > 0 ? `متبقي ${formatEgp(st.balance_due)}` : 'مسدد بالكامل'}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEnrollTarget(st);
                          setEnrollCourseId(courses[0] ? String(courses[0].id) : '');
                        }}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <BookPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>إضافة كورس</span>
                      </button>

                      {confirmDeleteId === st.id ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(st.id)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          تأكيد
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(st.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label={`حذف الطالب ${st.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="p-8 text-sm text-slate-500 text-center">لا يوجد طلبة مطابقون لنتيجة البحث.</p>
        )}
      </div>

      {/* Mobile Student Cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((st) => (
          <article key={st.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">{st.name}</h3>
                <p className="text-xs text-slate-500">
                  {st.age_group} · <span className="font-mono-num">{st.phone}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyCode(st.parent_code)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-mono-num font-semibold text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <span>{st.parent_code}</span>
                {copiedCode === st.parent_code ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-1">
              <div>
                ولي الأمر: {st.parent_name} (<span className="font-mono-num">{st.parent_phone}</span>)
              </div>
              <div>
                الكورسات:{' '}
                {st.enrollments.length > 0
                  ? st.enrollments.map((e) => e.course_title).join(' · ')
                  : 'غير مسجل بكورس'}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <div className="text-xs font-mono-num">
                <span className="font-bold text-emerald-700">مدفوع {formatEgp(st.total_paid)}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span className={st.balance_due > 0 ? 'text-amber-700 font-semibold' : 'text-slate-500'}>
                  {st.balance_due > 0 ? `متبقي ${formatEgp(st.balance_due)}` : 'خالص'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEnrollTarget(st);
                  setEnrollCourseId(courses[0] ? String(courses[0].id) : '');
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer"
              >
                + كورس
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
