import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32);

export type TokenRole = 'admin' | 'student' | 'teacher' | 'parent';

export interface AuthContext {
  role: TokenRole;
  userId?: number;
  fullName?: string;
}

function getSigningKey(): Buffer {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  return EPHEMERAL_SIGNING_KEY;
}

function hashWithSalt(secret: string, salt: string): string {
  return crypto.scryptSync(secret, salt, 64).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function hashUserPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashWithSalt(password, salt);
  return { hash, salt };
}

export function verifyUserPassword(password: string, hash: string, salt: string): boolean {
  if (!hash || !salt) return false;
  const candidate = hashWithSalt(password, salt);
  return safeEqualHex(candidate, hash);
}

export function getAuthStatus() {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    return { configured: true, envManaged: true };
  }
  const stored = db.prepare('SELECT id FROM admin_config WHERE id = 1').get() as { id: number } | undefined;
  return { configured: Boolean(stored), envManaged: false };
}

export function claimInitialAdminPasscode(passcode: string): { ok: boolean; error?: string } {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    return { ok: false, error: 'كلمة مرور الإدارة مُدارة عبر متغيرات البيئة.' };
  }
  const trimmed = passcode.trim();
  if (trimmed.length < 4 || trimmed.length > 64) {
    return { ok: false, error: 'يجب أن تتكون كلمة المرور من 4 إلى 64 حرفاً أو رقماً.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashWithSalt(trimmed, salt);
  const result = db
    .prepare(`
      INSERT INTO admin_config (id, passcode_hash, passcode_salt, updated_at)
      VALUES (1, ?, ?, datetime('now'))
      ON CONFLICT(id) DO NOTHING
    `)
    .run(hash, salt);

  if (result.changes === 0) {
    return { ok: false, error: 'تم إعداد كلمة مرور الإدارة مسبقاً.' };
  }
  return { ok: true };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    return safeEqualText(passcode.trim(), envPass);
  }
  const stored = db
    .prepare('SELECT passcode_hash, passcode_salt FROM admin_config WHERE id = 1')
    .get() as { passcode_hash: string; passcode_salt: string } | undefined;

  if (!stored) return false;
  const candidateHash = hashWithSalt(passcode.trim(), stored.passcode_salt);
  return safeEqualHex(candidateHash, stored.passcode_hash);
}

export function issueAccountToken(ctx: AuthContext): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: ctx.role,
      userId: ctx.userId ?? 0,
      fullName: ctx.fullName ?? '',
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function issueSessionToken(): string {
  return issueAccountToken({ role: 'admin', userId: 0, fullName: 'إدارة الأكاديمية' });
}

export function verifyTokenContext(token: string | undefined): AuthContext | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('base64url');
  if (!safeEqualText(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      userId?: number;
      fullName?: string;
      exp?: number;
    };
    const validRoles: TokenRole[] = ['admin', 'student', 'teacher', 'parent'];
    if (
      !decoded.role ||
      !validRoles.includes(decoded.role as TokenRole) ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }
    return {
      role: decoded.role as TokenRole,
      userId: typeof decoded.userId === 'number' ? decoded.userId : 0,
      fullName: typeof decoded.fullName === 'string' ? decoded.fullName : '',
    };
  } catch {
    return null;
  }
}

export function verifySessionToken(token: string | undefined): boolean {
  const ctx = verifyTokenContext(token);
  return ctx?.role === 'admin';
}

export function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

export function getAuthContext(res: Response): AuthContext | undefined {
  return res.locals.auth as AuthContext | undefined;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const ctx = verifyTokenContext(extractBearerToken(req));
  if (!ctx) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول لإتمام هذا الإجراء.' });
    return;
  }
  res.locals.auth = ctx;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const ctx = verifyTokenContext(extractBearerToken(req));
  if (!ctx || ctx.role !== 'admin') {
    res.status(401).json({ error: 'يلزم تسجيل دخول الإدارة لإتمام هذا الإجراء.' });
    return;
  }
  res.locals.auth = ctx;
  next();
}

export function requireTeacherOrAdmin(req: Request, res: Response, next: NextFunction): void {
  const ctx = verifyTokenContext(extractBearerToken(req));
  if (!ctx || (ctx.role !== 'teacher' && ctx.role !== 'admin')) {
    res.status(403).json({ error: 'هذا الإجراء متاح للمعلم أو الإدارة فقط.' });
    return;
  }
  res.locals.auth = ctx;
  next();
}

export function requireRole(role: TokenRole) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ctx = verifyTokenContext(extractBearerToken(req));
    if (!ctx || ctx.role !== role) {
      res.status(403).json({ error: 'ليست لديك صلاحية الوصول إلى هذه اللوحة.' });
      return;
    }
    res.locals.auth = ctx;
    next();
  };
}
