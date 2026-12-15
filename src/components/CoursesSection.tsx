import { BookOpen, Calendar, CheckCircle2, Edit3, Plus, Trash2, Users, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest, formatEgp } from '../api';
import type { Course } from '../types';
import { ResilientImage } from './ResilientImage';

interface CoursesSectionProps {
  courses: Course[];
  isAdmin: boolean;
  token: string | null;
  onRefresh: () => Promise<void>;
  onRequireAdmin: () => void;
}

const IMAGE_PRESETS = [
  { label: 'بايثون والبيانات', value: '/src/assets/images/course_python_card_1795429488405.jpg' },
  { label: 'تطوير الويب', value: '/src/assets/images/course_web_card_1795429488275.jpg' },
  { label: 'الذكاء الاصطناعي', value: '/src/assets/images/course_ai_card_1795429487879.jpg' },
  { label: 'طلاب مصريون - الناشئين', value: '/src/assets/images/egyptian_junior_coders_1795430142774.jpg' },
  { label: 'طلاب مصريون - المعمل', value: '/src/assets/images/egyptian_coding_hero_1795430143924.jpg' },
];

export function CoursesSection({
  courses,
  isAdmin,
  token,
  onRefresh,
  onRequireAdmin,
}: CoursesSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('لغات البرمجة');
  const [level, setLevel] = useState('مبتدئ - متوسط');
  const [instructor, setInstructor] = useState('');
  const [priceEgp, setPriceEgp] = useState('2400');
  const [sessionsTotal, setSessionsTotal] = useState('16');
  const [scheduleText, setScheduleText] = useState('');
  const [description, setDescription] = useState('');
  const [trackType, setTrackType] = useState<'academy' | 'school_ict' | 'baccalaureate' | 'free_intro'>('academy');
  const [languageTrack, setLanguageTrack] = useState('عربي');
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = ['الكل', ...Array.from(new Set(courses.map((c) => c.category)))];
  const filteredCourses =
    selectedCategory === 'الكل' ? courses : courses.filter((c) => c.category === selectedCategory);

  function openCreate() {
    if (!isAdmin) {
      onRequireAdmin();
      return;
    }
    setEditingId(null);
    setTitle('');
    setCategory('لغات البرمجة');
    setLevel('مبتدئ - متوسط');
    setInstructor('');
    setPriceEgp('2400');
    setSessionsTotal('16');
    setScheduleText('');
    setDescription('');
    setTrackType('academy');
    setLanguageTrack('عربي');
    setImageUrl(IMAGE_PRESETS[0].value);
    setError(null);
    setShowForm(true);
  }

  function openEdit(course: Course) {
    if (!isAdmin) {
      onRequireAdmin();
      return;
    }
    setEditingId(course.id);
    setTitle(course.title);
    setCategory(course.category);
    setLevel(course.level);
    setInstructor(course.instructor);
    setPriceEgp(String(course.price_egp));
    setSessionsTotal(String(course.sessions_total));
    setScheduleText(course.schedule_text);
    setDescription(course.description);
    setTrackType(course.track_type || 'academy');
    setLanguageTrack(course.language_track || 'عربي');
    setImageUrl(course.image_url || IMAGE_PRESETS[0].value);
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        category,
        level,
        instructor,
        price_egp: trackType === 'free_intro' ? 0 : Number(priceEgp),
        sessions_total: Number(sessionsTotal),
        schedule_text: scheduleText,
        description,
        track_type: trackType,
        language_track: languageTrack,
        image_url: imageUrl,
      };
      if (editingId) {
        await apiRequest(`/api/courses/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
      } else {
        await apiRequest('/api/courses', { method: 'POST', body: JSON.stringify(payload) }, token);
      }
      setShowForm(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ بيانات الكورس.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await apiRequest(`/api/courses/${id}`, { method: 'DELETE' }, token);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف الكورس.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2447]">الكورسات وأسعار الاشتراكات</h1>
          <p className="text-sm text-blue-900/65">
            الخطط التدريبية المتاحة في <span dir="ltr">i&apos;m a coder</span> مع أسعار الكورسات ونسب الحضور الفعلية
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>إضافة كورس جديد</span>
        </button>
      </div>

      {/* Category filter bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#0B2447] text-white'
                : 'bg-white border border-blue-100 text-blue-900/70 hover:text-[#0B2447]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'تعديل بيانات الكورس والسعر' : 'إضافة كورس تدريبي جديد'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="إغلاق النموذج"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">اسم الكورس</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: تطوير تطبيقات الموبايل Flutter"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">التخصص</label>
              <input
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">المستوى</label>
              <input
                required
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">اسم المحاضر</label>
              <input
                required
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="م. ..."
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">سعر الكورس (ج.م)</label>
              <input
                type="number"
                min={0}
                required
                value={priceEgp}
                onChange={(e) => setPriceEgp(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">عدد السيشنات</label>
              <input
                type="number"
                min={1}
                required
                value={sessionsTotal}
                onChange={(e) => setSessionsTotal(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">مواعيد الكورس</label>
              <input
                required
                value={scheduleText}
                onChange={(e) => setScheduleText(e.target.value)}
                placeholder="الأحد والأربعاء · 6:00 م"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">صورة الغلاف</label>
              <select
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {IMAGE_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2447] mb-1">المسار الدراسي</label>
              <select
                value={trackType}
                onChange={(e) => setTrackType(e.target.value as 'academy' | 'school_ict' | 'baccalaureate' | 'free_intro')}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-blue-200 text-sm bg-white"
              >
                <option value="academy">كورس أكاديمي</option>
                <option value="school_ict">منهج ICT للمدارس</option>
                <option value="baccalaureate">منهج برمجة بكالوريا</option>
                <option value="free_intro">كورس مجاني تعريفي</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2447] mb-1">لغة التدريس</label>
              <select
                value={languageTrack}
                onChange={(e) => setLanguageTrack(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-blue-200 text-sm bg-white"
              >
                <option value="عربي">عربي</option>
                <option value="لغات (English)">لغات (English)</option>
                <option value="عربي ولغات">عربي ولغات</option>
              </select>
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">وصف مختصر</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="مخرجات الكورس والمشاريع العملية"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'جاري الحفظ...' : editingId ? 'حفظ التعديلات' : 'إضافة الكورس'}
            </button>
          </div>
        </form>
      )}

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredCourses.map((course) => (
          <article
            key={course.id}
            className="bg-white border border-blue-100 rounded-2xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] bg-blue-50 overflow-hidden">
                <ResilientImage
                  src={course.image_url}
                  alt={course.title}
                  fallbackTitle={course.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-blue-900/60">
                  <span>
                    {course.category} · {course.level} · {course.language_track || 'عربي'}
                  </span>
                  <span className="font-mono-num font-bold text-base text-blue-700">
                    {course.is_free === 1 || course.price_egp === 0 ? 'مجاني · 0 ج.م' : formatEgp(course.price_egp)}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-[#0B2447]">{course.title}</h3>
                {course.description && (
                  <p className="text-sm text-blue-900/75 leading-relaxed">{course.description}</p>
                )}

                <div className="pt-2 grid grid-cols-3 gap-2 text-xs text-blue-900/75 border-t border-blue-50">
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" aria-hidden="true" />
                    <span className="font-mono-num">{course.sessions_total} سيشن</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden="true" />
                    <span className="font-mono-num">{course.enrolled_count} طالب</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                    <span className="font-mono-num text-blue-700 font-semibold">
                      {course.attendance_rate}% حضور
                    </span>
                  </div>
                </div>

                <div className="text-xs text-blue-900/65 flex flex-wrap items-center gap-2 pt-1">
                  <span>المحاضر: {course.instructor}</span>
                  <span aria-hidden="true">·</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                    <span>{course.schedule_text}</span>
                  </span>
                </div>
              </div>
            </div>

            {isAdmin && (
              <div className="px-6 py-3 bg-blue-50/50 border-t border-blue-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openEdit(course)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#0B2447] hover:bg-white border border-transparent hover:border-blue-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تعديل السعر والبيانات</span>
                </button>

                {confirmDeleteId === course.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(course.id)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      تأكيد الحذف
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[36px] px-2 py-1 text-xs text-slate-600 cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(course.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>حذف</span>
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
