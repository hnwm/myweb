import { Award, Calendar, CheckCircle2, Flame, Gift, GraduationCap, Radio, Star, TrendingUp, Users } from 'lucide-react';
import { formatEgp } from '../api';
import type { AppSection, HighlightsData } from '../types';
import { ResilientImage } from './ResilientImage';

interface OverviewSectionProps {
  data: HighlightsData;
  onNavigate: (section: AppSection) => void;
}

export function OverviewSection({ data, onNavigate }: OverviewSectionProps) {
  const { summary, bestCourse, highestAttendanceCourse, smartestStudent, topExamScorers, upcomingSessions } = data;

  return (
    <div className="space-y-8">
      {/* 2-Column Split Hero (Blue Theme + Egyptian Students) */}
      <section className="bg-gradient-to-br from-[#0B2447] via-[#133366] to-[#1D4ED8] text-white border border-blue-900/40 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-sky-200">
                <span>أكاديمية البرمجة التطبيقية</span>
                <span aria-hidden="true">·</span>
                <span>إدارة الكورسات والطلبة</span>
                <span aria-hidden="true">·</span>
                <span>بوابة الطالب وولي الأمر</span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight max-w-2xl">
                منصة <span dir="ltr" className="text-sky-300 inline-block">i&apos;m a coder</span> لصناعة جيل يبني البرمجيات باحتراف
              </h1>

              <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-2xl">
                نظام متكامل لمتابعة المسارات البرمجية، تسجيل الحضور والانصراف بالوقت الدقيق، إدارة اشتراكات الطلبة، رصد درجات الامتحانات والتقييمات، وتمكين الطالب وولي الأمر من متابعة التقدم لحظياً.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#0B2447] text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                تسجيل جديد ودخول الداش بورد
              </button>
              <button
                type="button"
                onClick={() => onNavigate('parents')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                بوابة الطالب وولي الأمر
              </button>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                الكورسات والأسعار
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[240px] lg:min-h-[340px] bg-blue-950">
            <ResilientImage
              src="/src/assets/images/egyptian_coding_hero_1795430143924.jpg"
              alt="طلاب مصريون يتعلمون البرمجة معاً في أكاديمية i'm a coder"
              fallbackTitle="i'm a coder Academy"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width KPI Strip */}
      <section aria-label="إحصائيات الأكاديمية" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-blue-100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-blue-900/65 text-xs mb-2">
            <span>الكورسات النشطة</span>
            <GraduationCap className="w-4 h-4 text-blue-700" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#0B2447] font-mono-num">{summary.active_courses}</p>
          <p className="text-xs text-blue-900/60 mt-1">مسارات برمجية متكاملة</p>
        </div>

        <div className="bg-white border border-blue-100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-blue-900/65 text-xs mb-2">
            <span>الطلبة المقيدون</span>
            <Users className="w-4 h-4 text-sky-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#0B2447] font-mono-num">{summary.active_students}</p>
          <p className="text-xs text-blue-900/60 mt-1">متابعة فردية وتقييم مستمر</p>
        </div>

        <div className="bg-white border border-blue-100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-blue-900/65 text-xs mb-2">
            <span>إجمالي السيشنات</span>
            <Calendar className="w-4 h-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#0B2447] font-mono-num">{summary.total_sessions}</p>
          <p className="text-xs text-blue-900/60 mt-1">حضور فعلي ومتابعة أونلاين</p>
        </div>

        <div className="bg-white border border-blue-100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-blue-900/65 text-xs mb-2">
            <span>الامتحانات والتقييمات</span>
            <Award className="w-4 h-4 text-indigo-700" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#0B2447] font-mono-num">{summary.total_exams}</p>
          <p className="text-xs text-blue-900/60 mt-1">اختبارات عملية ونظرية</p>
        </div>
      </section>

      {/* Specialized Tracks & Live Streaming Quick Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="المسارات التعليمية والبث المباشر">
        <button
          type="button"
          onClick={() => onNavigate('curricula')}
          className="text-right bg-white hover:bg-blue-50/50 border border-blue-100 rounded-2xl p-5 transition-colors flex flex-col justify-between gap-2 cursor-pointer"
        >
          <span className="text-xs font-bold text-blue-700">مناهج المدارس المصرية</span>
          <h3 className="text-base font-bold text-[#0B2447]">منهج الـ ICT وبرمجة البكالوريا (عربي ولغات)</h3>
          <p className="text-xs text-blue-900/65">تأسيس عملي لطلاب ابتدائي وإعدادي وثانوي عربي ولغات</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('curricula')}
          className="text-right bg-white hover:bg-blue-50/50 border border-blue-100 rounded-2xl p-5 transition-colors flex flex-col justify-between gap-2 cursor-pointer"
        >
          <span className="text-xs font-bold text-sky-700 flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5" aria-hidden="true" />
            <span>متاح مجاناً الآن</span>
          </span>
          <h3 className="text-base font-bold text-[#0B2447]">كورسات مجانية تعريفية وورش تأسيس</h3>
          <p className="text-xs text-blue-900/65">سجل مجاناً واحصل على كود المتابعة وحضور الورش</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('live')}
          className="text-right bg-[#0B2447] hover:bg-[#19376D] text-white border border-[#19376D] rounded-2xl p-5 transition-colors flex flex-col justify-between gap-2 cursor-pointer"
        >
          <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>بث مباشر تفاعلي ({data.liveSessions?.length || 0} غرف)</span>
          </span>
          <h3 className="text-base font-bold text-white">حضور لايف للكورسات والدورات</h3>
          <p className="text-xs text-blue-100/80">سجل حضورك اللايف الآن وادخل القاعة المباشرة</p>
        </button>
      </section>

      {/* Best of Academy: Best Course, Highest Attendance Course, Smartest Student */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#0B2447]">منصة التميز والصدارة</h2>
            <p className="text-sm text-blue-900/65">مؤشرات محسوبة تلقائياً من سجلات الحضور ودرجات الامتحانات والتقييمات</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="min-h-[40px] px-3 py-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            عرض كل النتائج والتقييمات
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Best Course */}
          <article className="bg-white border border-blue-100 rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-700 flex items-center gap-1.5">
                  <Award className="w-4 h-4" aria-hidden="true" />
                  <span>أفضل كورس</span>
                </span>
                {bestCourse && (
                  <span className="text-xs font-mono-num font-semibold text-[#0B2447]">
                    تقييم {bestCourse.rating}/5
                  </span>
                )}
              </div>

              {bestCourse ? (
                <>
                  <h3 className="text-lg font-bold text-[#0B2447]">{bestCourse.title}</h3>
                  <div className="text-xs text-blue-900/65 flex flex-wrap items-center gap-1.5">
                    <span>{bestCourse.instructor}</span>
                    <span aria-hidden="true">·</span>
                    <span>{bestCourse.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{formatEgp(bestCourse.price_egp)}</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-blue-900/60">لا توجد بيانات كافية بعد</p>
              )}
            </div>

            {bestCourse && (
              <div className="pt-4 border-t border-blue-50 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-blue-900/60 block">متوسط الامتحانات</span>
                  <span className="text-base font-bold text-[#0B2447] font-mono-num">{bestCourse.avg_exam_pct}%</span>
                </div>
                <div>
                  <span className="text-blue-900/60 block">نسبة الحضور</span>
                  <span className="text-base font-bold text-blue-700 font-mono-num">{bestCourse.attendance_rate}%</span>
                </div>
              </div>
            )}
          </article>

          {/* Highest Attendance Course */}
          <article className="bg-white border border-blue-100 rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>أعلى كورس حضور</span>
                </span>
                {highestAttendanceCourse && (
                  <span className="text-xs font-mono-num font-semibold text-sky-700">
                    {highestAttendanceCourse.attendance_rate}% التزام
                  </span>
                )}
              </div>

              {highestAttendanceCourse ? (
                <>
                  <h3 className="text-lg font-bold text-[#0B2447]">{highestAttendanceCourse.title}</h3>
                  <div className="text-xs text-blue-900/65 flex flex-wrap items-center gap-1.5">
                    <span>{highestAttendanceCourse.instructor}</span>
                    <span aria-hidden="true">·</span>
                    <span>{highestAttendanceCourse.schedule_text}</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-blue-900/60">لا توجد سجلات حضور بعد</p>
              )}
            </div>

            {highestAttendanceCourse && (
              <div className="pt-4 border-t border-blue-50 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-blue-900/60 block">حضور مسجل</span>
                  <span className="text-base font-bold text-[#0B2447] font-mono-num">
                    {highestAttendanceCourse.present_marks} / {highestAttendanceCourse.total_marks}
                  </span>
                </div>
                <div>
                  <span className="text-blue-900/60 block">عدد الطلبة</span>
                  <span className="text-base font-bold text-[#0B2447] font-mono-num">
                    {highestAttendanceCourse.enrolled_count} طالب
                  </span>
                </div>
              </div>
            )}
          </article>

          {/* Smartest Student */}
          <article className="bg-[#0B2447] text-white border border-[#19376D] rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" aria-hidden="true" />
                  <span>أشطر طالب في الأكاديمية</span>
                </span>
                {smartestStudent && (
                  <span className="text-xs font-mono-num font-semibold text-sky-200">
                    تقييم {smartestStudent.avg_evaluation}/5
                  </span>
                )}
              </div>

              {smartestStudent ? (
                <>
                  <h3 className="text-lg font-bold text-white">{smartestStudent.name}</h3>
                  <div className="text-xs text-blue-200/85 flex flex-wrap items-center gap-1.5">
                    <span>{smartestStudent.primary_course}</span>
                    <span aria-hidden="true">·</span>
                    <span>{smartestStudent.age_group}</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-blue-200">لم يتم رصد تقييمات بعد</p>
              )}
            </div>

            {smartestStudent && (
              <div className="pt-4 border-t border-[#19376D] grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-blue-200/75 block">متوسط الامتحانات</span>
                  <span className="text-base font-bold text-sky-300 font-mono-num">{smartestStudent.avg_exam_pct}%</span>
                </div>
                <div>
                  <span className="text-blue-200/75 block">معدل الحضور</span>
                  <span className="text-base font-bold text-white font-mono-num">{smartestStudent.attendance_rate}%</span>
                </div>
              </div>
            )}
          </article>
        </div>
      </section>

      {/* Top Exam Scorers + Upcoming Sessions Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Top Exam Scorers */}
        <div className="lg:col-span-7 bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0B2447]">الأعلى في الامتحانات</h2>
            </div>
            <span className="text-xs text-blue-900/60">أعلى الدرجات والتقييمات</span>
          </div>

          <div className="divide-y divide-blue-50">
            {topExamScorers.slice(0, 5).map((item, idx) => (
              <div key={item.result_id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-blue-50/40 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-800 text-xs font-bold font-mono-num flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B2447] truncate">{item.student_name}</p>
                    <p className="text-xs text-blue-900/60 truncate">
                      {item.exam_title} · {item.course_title}
                    </p>
                  </div>
                </div>

                <div className="text-left shrink-0">
                  <p className="text-sm font-bold text-blue-700 font-mono-num">
                    {item.score}/{item.max_score} ({item.percentage}%)
                  </p>
                  <p className="text-xs text-sky-700 flex items-center justify-end gap-1">
                    <Star className="w-3 h-3 fill-sky-500 text-sky-500" aria-hidden="true" />
                    <span className="font-mono-num">{item.evaluation_rating}/5</span>
                  </p>
                </div>
              </div>
            ))}
            {topExamScorers.length === 0 && (
              <p className="p-6 text-sm text-blue-900/60 text-center">لم يتم رصد درجات امتحانات بعد.</p>
            )}
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="lg:col-span-5 bg-white border border-blue-100 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0B2447]">السيشنات القادمة</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              إدارة السيشنات
            </button>
          </div>

          <div className="divide-y divide-blue-50">
            {upcomingSessions.map((ses) => (
              <div key={ses.id} className="px-6 py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-blue-900/60">
                  <span>{ses.course_title}</span>
                  <span className="font-mono-num">{ses.session_date}</span>
                </div>
                <p className="text-sm font-semibold text-[#0B2447]">
                  سيشن {ses.session_number}: {ses.title}
                </p>
                <div className="text-xs text-blue-900/60 flex flex-wrap items-center gap-2">
                  <span className="font-mono-num">
                    {ses.start_time} - {ses.end_time}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ses.room_or_link}</span>
                </div>
              </div>
            ))}
            {upcomingSessions.length === 0 && (
              <p className="p-6 text-sm text-blue-900/60 text-center">لا توجد سيشنات مجدولة حالياً.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
