export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || 'حدث خطأ أثناء الاتصال بالخادم.');
  }
  return data;
}

export function formatEgp(amount: number): string {
  return `${new Intl.NumberFormat('en-US').format(Math.round(amount))} ج.م`;
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case 'cash':
      return 'نقدي (كاش)';
    case 'vodafone_cash':
      return 'فودافون كاش';
    case 'instapay':
      return 'إنستاباي';
    case 'bank_transfer':
      return 'تحويل بنكي';
    default:
      return method;
  }
}
