import { Award, BookOpen, CalendarCheck, CreditCard, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { formatEgp } from '../api';
import type { AdminWorkspaceData, AppSection } from '../types';

interface AdminOverviewHubProps {
  workspace: AdminWorkspaceData;
  onNavigate: (section: AppSection) => void;
}

function roleLabel(role: string): string {
  switch (role) {
    case 'student':
      return 'طالب';
    case 'teacher':
      return 'معلم';
    case 'parent':
      return 'ولي أمر';
    default:
      return role;
  }
}

export function AdminOverviewHub({ workspace, onNavigate }: AdminOverviewHubProps) {
  const accounts = workspace.accounts ?? [];

  return (
    <div className="space-y-6">
      <section className="bg-gradient-to-br from-[#0B2447] to-[#19376D] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>داش بورد الأدمن · الإدارة الكاملة لمنصة i&apos;m a coder</span>
          </div>
          <h1 className="text-2xl font-bold text-white">لوحة تحكم الإدارة الشاملة</h1>
          <p className="text-sm text-blue-100/90 max-w-2xl">
            تحكم كامل في الكورسات، الطلبة، الحضور والانصراف، الاشتراكات والتحصيل، الامتحانات، والحسابات المسجلة على المنصة.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0 font-mono-num">
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3">
            <span className="text-[11px] text-blue-100/80 block">المحصّل الفعلي</span>
            <span className="text-base font-extrabold text-emerald-300">{formatEgp(workspace.financeSummary.totalRevenue)}</span>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3">
            <span className="text-[11px] text-blue-100/80 block">المتبقي</span>
            <span className="text-base font-extrabold text-sky-300">{formatEgp(workspace.financeSummary.totalPending)}</span>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-blue-100/80 block">الحسابات المسجلة</span>
            <span className="text-base font-extrabold text-white">{accounts.length}</span>
          </div>
        </div>
      </section>

      {/* Quick Admin Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { id: 'students' as AppSection, title: 'الطلبة', value: workspace.students.length, sub: 'إدارة وتسجيل', icon: Users },
          { id: 'courses' as AppSection, title: 'الكورسات', value: workspace.courses.length, sub: 'المناهج والأسعار', icon: BookOpen },
          { id: 'attendance' as AppSection, title: 'الحضور واللايف', value: workspace.sessions.length, sub: 'السيشنات والغياب', icon: CalendarCheck },
          { id: 'payments' as AppSection, title: 'الاشتراكات', value: workspace.payments.length, sub: 'الإيصالات والمالية', icon: CreditCard },
          { id: 'exams' as AppSection, title: 'الامتحانات', value: workspace.exams.length, sub: 'الدرجات والتقييمات', icon: Award },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="bg-white border border-blue-100 hover:border-blue-400 rounded-2xl p-5 text-right transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-blue-700 mb-3">
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-xl font-extrabold text-[#0B2447] font-mono-num">{card.value}</span>
              </div>
              <p className="text-sm font-bold text-[#0B2447]">{card.title}</p>
              <p className="text-xs text-blue-900/65 mt-0.5">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Registered Accounts Directory */}
      <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-blue-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0B2447]">سجل الحسابات المسجلة (طلبة · معلمون · أولياء أمور)</h2>
          </div>
          <span className="text-xs text-blue-900/60 font-mono-num">{accounts.length} حساب</span>
        </div>

        <div className="divide-y divide-blue-50">
          {accounts.map((acc) => (
            <div key={acc.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[#0B2447]">{acc.full_name}</p>
                <p className="text-xs text-blue-900/65 font-mono-num">
                  {acc.identifier}
                  {acc.specialty ? ` · ${acc.specialty}` : ''}
                </p>
              </div>
              <div className="text-xs font-bold text-blue-700 shrink-0">
                {roleLabel(acc.role)} · <span className="font-mono-num text-blue-900/60 font-normal">{acc.created_at.slice(0, 10)}</span>
              </div>
            </div>
          ))}
          {accounts.length === 0 && (
            <p className="p-8 text-sm text-blue-900/60 text-center">
              لم يقم أي طالب أو معلم أو ولي أمر بإنشاء حساب جديد عبر صفحة التسجيل حتى الآن.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
