import { Award, ClipboardCheck, Plus, Star, TrendingUp, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '../api';
import type { Course, ExamItem, ExamResultItem, StudentItem, StudentRank } from '../types';

interface ExamsEvaluationsSectionProps {
  courses: Course[];
  students: StudentItem[];
  exams: ExamItem[];
  examResults: ExamResultItem[];
  studentLeaderboard: StudentRank[];
  token: string;
  onRefresh: () => Promise<void>;
}

export function ExamsEvaluationsSection({
  courses,
  students,
  exams,
  examResults,
  studentLeaderboard,
  token,
  onRefresh,
}: ExamsEvaluationsSectionProps) {
  const [showNewExam, setShowNewExam] = useState(false);
  const [showGradeForm, setShowGradeForm] = useState(false);
  const [courseFilter, setCourseFilter] = useState<string>('all');

  // New exam form
  const [examCourseId, setExamCourseId] = useState<string>(courses[0] ? String(courses[0].id) : '');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(new Date().toISOString().slice(0, 10));
  const [maxScore, setMaxScore] = useState('100');
  const [passingScore, setPassingScore] = useState('60');

  // Grade form
  const [gradeExamId, setGradeExamId] = useState<string>(exams[0] ? String(exams[0].id) : '');
  const [gradeStudentId, setGradeStudentId] = useState<string>(students[0] ? String(students[0].id) : '');
  const [score, setScore] = useState('90');
  const [evalRating, setEvalRating] = useState('5');
  const [feedback, setFeedback] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateExam(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await apiRequest<{ id: number }>(
        '/api/exams',
        {
          method: 'POST',
          body: JSON.stringify({
            course_id: Number(examCourseId),
            title: examTitle,
            exam_date: examDate,
            max_score: Number(maxScore),
            passing_score: Number(passingScore),
          }),
        },
        token
      );
      setExamTitle('');
      setShowNewExam(false);
      setGradeExamId(String(created.id));
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الامتحان.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveGrade(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest(
        '/api/exam-results',
        {
          method: 'POST',
          body: JSON.stringify({
            exam_id: Number(gradeExamId || exams[0]?.id),
            student_id: Number(gradeStudentId || students[0]?.id),
            score: Number(score),
            evaluation_rating: Number(evalRating),
            teacher_feedback: feedback,
          }),
        },
        token
      );
      setFeedback('');
      setShowGradeForm(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الدرجة والتقييم.');
    } finally {
      setSaving(false);
    }
  }

  const filteredResults =
    courseFilter === 'all' ? examResults : examResults.filter((r) => r.course_id === Number(courseFilter));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">الامتحانات والتقييمات والأعلى درجات</h1>
          <p className="text-sm text-slate-500">
            إنشاء الاختبارات، رصد الدرجات وملاحظات المحاضرين، وترتيب أشطر الطلبة والأعلى في الامتحانات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowGradeForm((prev) => !prev);
              setShowNewExam(false);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            <span>رصد درجة وتقييم</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowNewExam((prev) => !prev);
              setShowGradeForm(false);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>امتحان جديد</span>
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {showNewExam && (
        <form onSubmit={handleCreateExam} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">إضافة امتحان أو تقييم عملي جديد</h2>
            <button
              type="button"
              onClick={() => setShowNewExam(false)}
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
                value={examCourseId}
                onChange={(e) => setExamCourseId(e.target.value)}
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
              <label className="block text-xs font-medium text-slate-700 mb-1">عنوان الامتحان</label>
              <input
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="مثال: اختبار نهاية المستوى الأول"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">تاريخ الامتحان</label>
              <input
                type="date"
                required
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">الدرجة النهائية</label>
              <input
                type="number"
                min={1}
                required
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">درجة النجاح</label>
              <input
                type="number"
                min={0}
                required
                value={passingScore}
                onChange={(e) => setPassingScore(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowNewExam(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'جاري الحفظ...' : 'إنشاء الامتحان'}
            </button>
          </div>
        </form>
      )}

      {showGradeForm && (
        <form onSubmit={handleSaveGrade} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">رصد درجة امتحان وتقييم محاضر</h2>
            <button
              type="button"
              onClick={() => setShowGradeForm(false)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">الامتحان</label>
              <select
                value={gradeExamId}
                onChange={(e) => setGradeExamId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} (من {ex.max_score})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">الطالب</label>
              <select
                value={gradeStudentId}
                onChange={(e) => setGradeStudentId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">الدرجة</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">التقييم (1-5)</label>
                <select
                  value={evalRating}
                  onChange={(e) => setEvalRating(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-mono-num"
                >
                  <option value="5">5 / 5 ممتاز</option>
                  <option value="4">4 / 5 جيد جداً</option>
                  <option value="3">3 / 5 جيد</option>
                  <option value="2">2 / 5 مقبول</option>
                  <option value="1">1 / 5 يحتاج دعم</option>
                </select>
              </div>
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">تقييم وملاحظات المحاضر لولي الأمر</label>
              <input
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="مثال: استيعاب ممتاز وتطبيق عملي دقيق"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowGradeForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ النتيجة والتقييم'}
            </button>
          </div>
        </form>
      )}

      {/* Smartest Students Ranking + Detailed Exam Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">ترتيب أشطر الطلبة</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {studentLeaderboard.map((st, idx) => (
              <div key={st.id} className="px-6 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold font-mono-num flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{st.name}</p>
                    <p className="text-xs text-slate-500 truncate">{st.primary_course}</p>
                  </div>
                </div>
                <div className="text-left shrink-0 font-mono-num">
                  <p className="text-sm font-bold text-blue-700">{st.avg_exam_pct}% امتحانات</p>
                  <p className="text-xs text-emerald-700">{st.attendance_rate}% حضور</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">درجات الامتحانات والتقييمات</h2>
            </div>

            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="all">كل الكورسات</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredResults.map((res) => {
              const pct = Math.round((res.score / res.max_score) * 100);
              const passed = res.score >= res.passing_score;
              return (
                <div key={res.id} className="px-6 py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{res.student_name}</p>
                      <p className="text-xs text-slate-500">
                        {res.exam_title} · {res.course_title}
                      </p>
                    </div>
                    <div className="text-left shrink-0">
                      <p className="text-sm font-bold font-mono-num text-blue-700">
                        {res.score}/{res.max_score} ({pct}%)
                      </p>
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <span className={passed ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                          {passed ? 'ناجح' : 'إعادة'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 flex items-center gap-0.5 font-mono-num">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                          <span>{res.evaluation_rating}/5</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  {res.teacher_feedback && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg">{res.teacher_feedback}</p>
                  )}
                </div>
              );
            })}
            {filteredResults.length === 0 && (
              <p className="p-6 text-sm text-slate-500 text-center">لا توجد نتائج امتحانات مسجلة لهذا الفلتر.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
