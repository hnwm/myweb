import { CheckCircle2, CreditCard, Plus, Receipt, Trash2, Wallet, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest, formatEgp, paymentMethodLabel } from '../api';
import type { Course, PaymentItem, StudentItem } from '../types';

interface PaymentsSectionProps {
  students: StudentItem[];
  courses: Course[];
  payments: PaymentItem[];
  financeSummary: {
    totalRevenue: number;
    totalExpected: number;
    totalPending: number;
  };
  token: string;
  onRefresh: () => Promise<void>;
}

export function PaymentsSection({
  students,
  courses,
  payments,
  financeSummary,
  token,
  onRefresh,
}: PaymentsSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [methodFilter, setMethodFilter] = useState<string>('all');

  const [studentId, setStudentId] = useState<string>(students[0] ? String(students[0].id) : '');
  const [courseId, setCourseId] = useState<string>(courses[0] ? String(courses[0].id) : '');
  const [amountEgp, setAmountEgp] = useState('1200');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'vodafone_cash' | 'instapay' | 'bank_transfer'>('instapay');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedStudent = students.find((s) => s.id === Number(studentId));
  const availableCourses =
    selectedStudent && selectedStudent.enrollments.length > 0
      ? selectedStudent.enrollments.map((e) => ({ id: e.course_id, title: e.course_title }))
      : courses.map((c) => ({ id: c.id, title: c.title }));

  async function handleAddPayment(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest(
        '/api/payments',
        {
          method: 'POST',
          body: JSON.stringify({
            student_id: Number(studentId),
            course_id: Number(courseId || availableCourses[0]?.id),
            amount_egp: Number(amountEgp),
            payment_method: paymentMethod,
            payment_date: paymentDate,
            notes,
          }),
        },
        token
      );
      setNotes('');
      setShowForm(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدفعة.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePayment(id: number) {
    try {
      await apiRequest(`/api/payments/${id}`, { method: 'DELETE' }, token);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف الإيصال.');
    }
  }

  const filteredPayments =
    methodFilter === 'all' ? payments : payments.filter((p) => p.payment_method === methodFilter);

  const studentsWithDue = students.filter((s) => s.total_agreed > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">نظام دفع الاشتراكات والمستحقات</h1>
          <p className="text-sm text-slate-500">
            إدارة مدفوعات الطلبة، إصدار الإيصالات، ومتابعة المبالغ المتبقية لكل مشترك
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>تسجيل دفعة اشتراك</span>
        </button>
      </div>

      {/* Finance Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>إجمالي المتحصلات</span>
            <Wallet className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 font-mono-num">
            {formatEgp(financeSummary.totalRevenue)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>إجمالي الاشتراكات المتفق عليها</span>
            <CreditCard className="w-4 h-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono-num">
            {formatEgp(financeSummary.totalExpected)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>متبقي قيد التحصيل</span>
            <Receipt className="w-4 h-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-amber-700 font-mono-num">
            {formatEgp(financeSummary.totalPending)}
          </p>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {showForm && (
        <form onSubmit={handleAddPayment} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">إيصال تحصيل اشتراك جديد</h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">الطالب</label>
              <select
                value={studentId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setStudentId(newId);
                  const st = students.find((s) => s.id === Number(newId));
                  if (st?.enrollments[0]) {
                    setCourseId(String(st.enrollments[0].course_id));
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} (متبقي {formatEgp(st.balance_due)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">الكورس</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">المبلغ المدفوع (ج.م)</label>
              <input
                type="number"
                min={1}
                required
                value={amountEgp}
                onChange={(e) => setAmountEgp(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">طريقة الدفع</label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as 'cash' | 'vodafone_cash' | 'instapay' | 'bank_transfer')
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="instapay">إنستاباي</option>
                <option value="vodafone_cash">فودافون كاش</option>
                <option value="cash">نقدي (كاش)</option>
                <option value="bank_transfer">تحويل بنكي</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">تاريخ السداد</label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ملاحظات الإيصال</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="دفعة أولى / استكمال اشتراك"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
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
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'جاري التسجيل...' : 'تأكيد وإصدار الإيصال'}
            </button>
          </div>
        </form>
      )}

      {/* Two-Column Split: Student Balances + Receipts History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">حالة اشتراكات الطلبة</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {studentsWithDue.map((st) => {
              const isPaid = st.balance_due === 0;
              return (
                <div key={st.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{st.name}</p>
                    <p className="text-xs text-slate-500 font-mono-num">
                      إجمالي {formatEgp(st.total_agreed)} · مدفوع {formatEgp(st.total_paid)}
                    </p>
                  </div>

                  <div className="text-left shrink-0">
                    {isPaid ? (
                      <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>مسدد بالكامل</span>
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-amber-700 font-mono-num">
                        متبقي {formatEgp(st.balance_due)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">سجل الإيصالات والمدفوعات</h2>
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="all">كل طرق الدفع</option>
              <option value="instapay">إنستاباي</option>
              <option value="vodafone_cash">فودافون كاش</option>
              <option value="cash">نقدي (كاش)</option>
              <option value="bank_transfer">تحويل بنكي</option>
            </select>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredPayments.map((pay) => (
              <div key={pay.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {pay.student_name} · {pay.course_title}
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono-num">{pay.receipt_no}</span> · {paymentMethodLabel(pay.payment_method)} ·{' '}
                    <span className="font-mono-num">{pay.payment_date}</span>
                  </p>
                  {pay.notes && <p className="text-xs text-slate-500 mt-0.5">{pay.notes}</p>}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold text-emerald-700 font-mono-num">
                    {formatEgp(pay.amount_egp)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeletePayment(pay.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label={`حذف الإيصال ${pay.receipt_no}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {filteredPayments.length === 0 && (
              <p className="p-6 text-sm text-slate-500 text-center">لا توجد مدفوعات مطابقة.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
