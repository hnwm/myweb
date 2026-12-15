import { BookOpen, Calendar, CheckCircle2, Code2, Gift, GraduationCap, Languages, Radio, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest, formatEgp } from '../api';
import type { AppSection, Course } from '../types';
import { ResilientImage } from './ResilientImage';

interface CurriculaFreeSectionProps {
  courses: Course[];
  onNavigate: (section: AppSection) => void;
  onRefresh: () => Promise<void>;
}

export function CurriculaFreeSection({ courses, onNavigate, onRefresh }: CurriculaFreeSectionProps) {
  const [activeTrack, setActiveTrack] = useState<'all' | 'school_ict' | 'baccalaureate' | 'free_intro'>('all');
  const [selectedFreeCourseId, setSelectedFreeCourseId] = useState<string>('');
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [ageGroup, setAgeGroup] = useState('الصف الأول الثانوي / بكالوريا');
  const [submitting, setSubmitting] = useState(false);
  const [enrollResult, setEnrollResult] = useState<{
    student_name: string;
    parent_code: string;
    course_title: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ictCourses = courses.filter((c) => c.track_type === 'school_ict');
  const bacCourses = courses.filter((c) => c.track_type === 'baccalaureate');
  const freeCourses = courses.filter((c) => c.is_free === 1 || c.track_type === 'free_intro');

  const visibleCourses =
    activeTrack === 'school_ict'
      ? ictCourses
      : activeTrack === 'baccalaureate'
      ? bacCourses
      : activeTrack === 'free_intro'
      ? freeCourses
      : [...ictCourses, ...bacCourses, ...freeCourses];

  async function handleFreeEnroll(e: FormEvent) {
    e.preventDefault();
    const targetCourseId = Number(selectedFreeCourseId || freeCourses[0]?.id);
    if (!targetCourseId) return;

    setSubmitting(true);
    setError(null);
    setEnrollResult(null);
    try {
      const res = await apiRequest<{
        ok: boolean;
        student_name: string;
        parent_code: string;
        course_title: string;
      }>('/api/public/free-enroll', {
        method: 'POST',
        body: JSON.stringify({
          course_id: targetCourseId,
          name: studentName,
          phone: studentPhone,
          age_group: ageGroup,
        }),
      });
      setEnrollResult(res);
      setStudentName('');
      setStudentPhone('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إتمام التسجيل المجاني.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#0B2447] via-[#14376E] to-[#1D4ED8] text-white rounded-2xl p-6 sm:p-8 space-y-4 border border-blue-900/40">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-sky-200">
          <span>مناهج المدارس المصرية</span>
          <span aria-hidden="true">·</span>
          <span>عربي ولغات</span>
          <span aria-hidden="true">·</span>
          <span>دورات تعريفية مجانية</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white max-w-2xl">
          منهج الـ ICT للمدارس ومنهج برمجة البكالوريا (عربي ولغات) والكورسات المجانية
        </h1>
        <p className="text-sm text-blue-100/90 max-w-3xl leading-relaxed">
          مسارات متخصصة تغطي منهج تكنولوجيا المعلومات والاتصالات ICT للمرحلتين الابتدائية والإعدادية، ومنهج البرمجة والذكاء الاصطناعي للبكالوريا المصرية (الشعبة العربية ومدارس اللغات)، بالإضافة إلى كورسات تعريفية مجانية وحضور مباشر (لايف).
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('live')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#0B2447] text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Radio className="w-4 h-4" aria-hidden="true" />
            <span>حضور البث المباشر (لايف)</span>
          </button>
          <a
            href="#free-register"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold flex items-center gap-2"
          >
            <Gift className="w-4 h-4" aria-hidden="true" />
            <span>سجل في كورس مجاني الآن</span>
          </a>
        </div>
      </section>

      {/* Track Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'all' as const, label: `جميع المسارات (${ictCourses.length + bacCourses.length + freeCourses.length})` },
          { id: 'school_ict' as const, label: `منهج ICT للمدارس (${ictCourses.length})` },
          { id: 'baccalaureate' as const, label: `برمجة بكالوريا عربي ولغات (${bacCourses.length})` },
          { id: 'free_intro' as const, label: `كورسات مجانية تعريفية (${freeCourses.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTrack(tab.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTrack === tab.id
                ? 'bg-[#0B2447] text-white'
                : 'bg-white border border-blue-100 text-blue-900/75 hover:text-[#0B2447]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Curricula & Free Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleCourses.map((course) => {
          const isFree = course.is_free === 1 || course.price_egp === 0;
          return (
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
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-blue-700 font-semibold flex items-center gap-1.5">
                      {course.track_type === 'school_ict' && <Code2 className="w-3.5 h-3.5" aria-hidden="true" />}
                      {course.track_type === 'baccalaureate' && <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />}
                      {course.track_type === 'free_intro' && <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-sky-700">
                        <Languages className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{course.language_track}</span>
                      </span>
                    </span>

                    <span className="font-mono-num font-bold text-base text-blue-700">
                      {isFree ? 'مجاني · 0 ج.م' : formatEgp(course.price_egp)}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[#0B2447]">{course.title}</h2>
                  <p className="text-xs text-blue-900/65">{course.level}</p>
                  {course.description && (
                    <p className="text-sm text-blue-900/80 leading-relaxed">{course.description}</p>
                  )}

                  <div className="pt-3 border-t border-blue-50 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900/70">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      <span className="font-mono-num">{course.sessions_total} سيشن</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      <span>{course.schedule_text}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-6 py-3.5 bg-blue-50/50 border-t border-blue-100 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#0B2447]">المحاضر: {course.instructor}</span>
                {isFree ? (
                  <a
                    href="#free-register"
                    onClick={() => setSelectedFreeCourseId(String(course.id))}
                    className="min-h-[38px] px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>اشترك مجاناً</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('live')}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-blue-800 text-xs font-semibold cursor-pointer"
                  >
                    حضور الحصة اللايف
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Free Intro Courses Self-Registration Box */}
      <section id="free-register" className="bg-white border border-blue-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#0B2447]">التسجيل الفوري في الكورسات المجانية التعريفية</h2>
          <p className="text-sm text-blue-900/65">
            سجل مجاناً واحصل فوراً على كود المتابعة الخاص بك لحضور السيشنات التعريفية اللايف ومتابعة جدولك في بوابة الطالب وولي الأمر.
          </p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

        {enrollResult && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-1.5 text-sm text-[#0B2447]">
            <div className="flex items-center gap-2 font-bold text-blue-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>تم تسجيل {enrollResult.student_name} بنجاح في: {enrollResult.course_title}</span>
            </div>
            <p className="text-xs text-blue-900/80">
              كود المتابعة وحضور البث المباشر الخاص بك هو:{' '}
              <strong className="font-mono-num text-blue-700 text-sm">{enrollResult.parent_code}</strong>
            </p>
          </div>
        )}

        <form onSubmit={handleFreeEnroll} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-[#0B2447] mb-1">اختر الكورس المجاني</label>
            <select
              value={selectedFreeCourseId || (freeCourses[0] ? String(freeCourses[0].id) : '')}
              onChange={(e) => setSelectedFreeCourseId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-blue-200 text-sm bg-white"
            >
              {freeCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0B2447] mb-1">اسم الطالب</label>
            <input
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="الاسم الكامل"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-blue-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0B2447] mb-1">رقم الهاتف</label>
            <input
              required
              value={studentPhone}
              onChange={(e) => setStudentPhone(e.target.value)}
              placeholder="010..."
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-blue-200 text-sm font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0B2447] mb-1">المرحلة الدراسية</label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-blue-200 text-sm bg-white"
            >
              <option value="ابتدائي ICT (عربي ولغات)">ابتدائي ICT (عربي ولغات)</option>
              <option value="إعدادي ICT (عربي ولغات)">إعدادي ICT (عربي ولغات)</option>
              <option value="الصف الأول الثانوي / بكالوريا">الصف الأول الثانوي / بكالوريا</option>
              <option value="طالب جامعي / مهتم بالبرمجة">طالب جامعي / مهتم بالبرمجة</option>
            </select>
          </div>

          <div className="md:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting || freeCourses.length === 0}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'جاري التسجيل...' : 'تأكيد التسجيل المجاني والحصول على الكود'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
