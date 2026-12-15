import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '../api';
import type { AuthStatus } from '../types';

interface AdminAuthGateProps {
  authStatus: AuthStatus;
  onAuthenticated: (token: string) => void;
  title?: string;
  description?: string;
}

export function AdminAuthGate({
  authStatus,
  onAuthenticated,
  title = 'تسجيل دخول إدارة الأكاديمية',
  description = 'هذا القسم مخصص لإدارة البيانات والمدفوعات والحضور. أدخل كلمة مرور الإدارة للمتابعة.',
}: AdminAuthGateProps) {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSetup = !authStatus.configured;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (passcode.trim().length < 4) {
      setError('يجب أن تتكون كلمة المرور من 4 أحرف أو أرقام على الأقل.');
      return;
    }

    if (isSetup && passcode.trim() !== confirmPasscode.trim()) {
      setError('كلمتا المرور غير متطابقتين.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isSetup ? '/api/auth/setup' : '/api/auth/login';
      const data = await apiRequest<{ token: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      onAuthenticated(data.token);
      setPasscode('');
      setConfirmPasscode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر التحقق من كلمة المرور.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="max-w-lg mx-auto bg-white border border-blue-100 rounded-2xl p-6 sm:p-8 my-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
          {isSetup ? (
            <ShieldCheck className="w-5 h-5 text-blue-700" aria-hidden="true" />
          ) : (
            <Lock className="w-5 h-5 text-blue-700" aria-hidden="true" />
          )}
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#0B2447]">
            {isSetup ? 'تعيين كلمة مرور الإدارة لأول مرة' : title}
          </h2>
          <p className="text-sm text-blue-900/65">
            {isSetup
              ? 'قم بإنشاء كلمة مرور لحماية لوحة إدارة الطلبة والاشتراكات قبل النشر على السيرفر.'
              : description}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="admin-passcode" className="block text-sm font-medium text-[#0B2447] mb-1.5">
            {isSetup ? 'كلمة مرور الإدارة الجديدة' : 'كلمة مرور الإدارة'}
          </label>
          <div className="relative">
            <input
              id="admin-passcode"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="أدخل كلمة المرور (4 أحرف على الأقل)"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-blue-200 bg-white text-[#0B2447] text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              required
            />
          </div>
        </div>

        {isSetup && (
          <div>
            <label htmlFor="admin-passcode-confirm" className="block text-sm font-medium text-[#0B2447] mb-1.5">
              تأكيد كلمة المرور
            </label>
            <input
              id="admin-passcode-confirm"
              type="password"
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              placeholder="أعد كتابة كلمة المرور"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-blue-200 bg-white text-[#0B2447] text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              required
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          <KeyRound className="w-4 h-4" aria-hidden="true" />
          <span>{loading ? 'جاري التحقق...' : isSetup ? 'حفظ كلمة المرور والدخول' : 'فتح لوحة الإدارة'}</span>
        </button>
      </form>
    </section>
  );
}
