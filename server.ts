import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  claimInitialAdminPasscode,
  extractBearerToken,
  getAuthContext,
  getAuthStatus,
  hashUserPassword,
  issueAccountToken,
  issueSessionToken,
  requireAdmin,
  requireRole,
  requireTeacherOrAdmin,
  verifyAdminPasscode,
  verifyTokenContext,
  verifyUserPassword,
} from './server/auth.ts';
import {
  buildStudentReport,
  db,
  getCourseAnalytics,
  getHighlights,
  initSchema,
  seedIfEmpty,
  type StudentRowForReport,
} from './server/db.ts';

initSchema();
seedIfEmpty();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function nonEmptyString(val: unknown, maxLen = 200): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

function optionalString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function positiveInt(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num <= 0) return null;
  return num;
}

function nonNegativeNumber(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: "i'm a coder" });
});

interface SafeUserRow {
  id: number;
  full_name: string;
  identifier: string;
  role: 'student' | 'teacher' | 'parent';
  linked_student_id: number | null;
  linked_parent_phone: string;
  linked_instructor_name: string;
  specialty: string;
  created_at: string;
}

function getSafeUserById(id: number): SafeUserRow | null {
  const row = db
    .prepare(`
      SELECT id, full_name, identifier, role, linked_student_id, linked_parent_phone, linked_instructor_name, specialty, created_at
      FROM users
      WHERE id = ?
    `)
    .get(id) as SafeUserRow | undefined;
  return row ?? null;
}

// Auth endpoints
app.get('/api/auth/status', (req, res) => {
  const status = getAuthStatus();
  const token = extractBearerToken(req);
  const ctx = verifyTokenContext(token);

  if (!ctx) {
    res.json({
      ...status,
      authenticated: false,
      role: null,
      user: null,
    });
    return;
  }

  if (ctx.role === 'admin') {
    res.json({
      ...status,
      authenticated: true,
      role: 'admin',
      user: {
        id: 0,
        full_name: 'إدارة الأكاديمية',
        identifier: 'admin',
        role: 'admin',
        linked_student_id: null,
        linked_parent_phone: '',
        linked_instructor_name: '',
        specialty: 'إدارة كاملة للمنصة',
        created_at: '',
      },
    });
    return;
  }

  const user = ctx.userId ? getSafeUserById(ctx.userId) : null;
  if (!user) {
    res.json({
      ...status,
      authenticated: false,
      role: null,
      user: null,
    });
    return;
  }

  res.json({
    ...status,
    authenticated: true,
    role: user.role,
    user,
  });
});

app.post('/api/auth/setup', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
  const result = claimInitialAdminPasscode(passcode);
  if (!result.ok) {
    res.status(400).json({ error: result.error || 'تعذر إعداد كلمة المرور.' });
    return;
  }
  const token = issueSessionToken();
  res.json({
    token,
    configured: true,
    role: 'admin',
    user: {
      id: 0,
      full_name: 'إدارة الأكاديمية',
      identifier: 'admin',
      role: 'admin',
      linked_student_id: null,
      linked_parent_phone: '',
      linked_instructor_name: '',
      specialty: 'إدارة كاملة للمنصة',
      created_at: '',
    },
  });
});

app.post('/api/auth/login', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
  const status = getAuthStatus();
  if (!status.configured) {
    res.status(400).json({ error: 'لم يتم تعيين كلمة مرور الإدارة بعد.' });
    return;
  }
  if (!verifyAdminPasscode(passcode)) {
    res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
    return;
  }
  const token = issueSessionToken();
  res.json({
    token,
    role: 'admin',
    user: {
      id: 0,
      full_name: 'إدارة الأكاديمية',
      identifier: 'admin',
      role: 'admin',
      linked_student_id: null,
      linked_parent_phone: '',
      linked_instructor_name: '',
      specialty: 'إدارة كاملة للمنصة',
      created_at: '',
    },
  });
});

// Public User Registration (Student, Teacher, Parent ONLY - Admin is never self-registered)
app.post('/api/accounts/register', (req, res) => {
  const role = req.body?.role;
  const fullName = nonEmptyString(req.body?.full_name, 100);
  const rawIdentifier = nonEmptyString(req.body?.identifier, 100);
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

  if (role !== 'student' && role !== 'teacher' && role !== 'parent') {
    res.status(400).json({ error: 'نوع الحساب المسموح بالتسجيل فيه هو طالب أو معلم أو ولي أمر فقط.' });
    return;
  }

  if (!fullName || !rawIdentifier || rawIdentifier.length < 4) {
    res.status(400).json({ error: 'يرجى إدخال الاسم الكامل ورقم الهاتف أو البريد الإلكتروني.' });
    return;
  }

  if (password.length < 4 || password.length > 64) {
    res.status(400).json({ error: 'كلمة المرور يجب أن تكون بين 4 و64 حرفاً.' });
    return;
  }

  const normalizedIdentifier = rawIdentifier.toLowerCase();
  const existingUser = db
    .prepare('SELECT id FROM users WHERE LOWER(identifier) = ?')
    .get(normalizedIdentifier) as { id: number } | undefined;

  if (existingUser) {
    res.status(409).json({ error: 'هذا الهاتف أو البريد مسجل بحساب آخر بالفعل. يمكنك تسجيل الدخول مباشرة.' });
    return;
  }

  const { hash, salt } = hashUserPassword(password);
  const phone = optionalString(req.body?.phone, 30) || rawIdentifier;
  const ageGroup = optionalString(req.body?.age_group, 60) || 'طالب جديد';
  const parentName = optionalString(req.body?.parent_name, 100) || `ولي أمر ${fullName}`;
  const parentPhone = optionalString(req.body?.parent_phone, 30) || phone;
  const existingCode = optionalString(req.body?.parent_code, 30).toUpperCase();
  const specialty = optionalString(req.body?.specialty, 120) || 'برمجة وتكنولوجيا المعلومات';
  const childCodeOrPhone = optionalString(req.body?.child_code_or_phone, 40);
  const freeCourseId = req.body?.course_id ? positiveInt(req.body.course_id) : null;

  db.exec('BEGIN');
  try {
    let linkedStudentId: number | null = null;
    let linkedParentPhone = '';
    let linkedInstructorName = '';

    if (role === 'student') {
      let matchedStudent = existingCode
        ? (db
            .prepare('SELECT id FROM students WHERE UPPER(parent_code) = ? LIMIT 1')
            .get(existingCode) as { id: number } | undefined)
        : undefined;

      if (!matchedStudent) {
        matchedStudent = db
          .prepare('SELECT id FROM students WHERE phone = ? OR phone = ? LIMIT 1')
          .get(phone, rawIdentifier) as { id: number } | undefined;
      }

      if (matchedStudent) {
        linkedStudentId = matchedStudent.id;
      } else {
        const today = new Date().toISOString().slice(0, 10);
        const randNum = Math.floor(100 + Math.random() * 899);
        const countRow = db.prepare('SELECT COALESCE(MAX(id), 100) AS maxId FROM students').get() as { maxId: number };
        const parentCode = `PAR-${countRow.maxId + 101}-${randNum}`.slice(0, 14);

        const stInfo = db
          .prepare(`
            INSERT INTO students (name, phone, age_group, parent_name, parent_phone, parent_code, join_date, status, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'حساب طالب مسجل ذاتياً من المنصة')
          `)
          .run(fullName, phone, ageGroup, parentName, parentPhone, parentCode, today);

        linkedStudentId = Number(stInfo.lastInsertRowid);
      }

      if (freeCourseId && linkedStudentId) {
        const course = db
          .prepare('SELECT id, price_egp, is_free FROM courses WHERE id = ?')
          .get(freeCourseId) as { id: number; price_egp: number; is_free: number } | undefined;
        if (course) {
          const today = new Date().toISOString().slice(0, 10);
          db.prepare(`
            INSERT INTO enrollments (student_id, course_id, agreed_price, enrolled_at, status)
            VALUES (?, ?, ?, ?, 'active')
            ON CONFLICT(student_id, course_id) DO NOTHING
          `).run(linkedStudentId, course.id, course.is_free ? 0 : course.price_egp, today);
        }
      }
    } else if (role === 'teacher') {
      linkedInstructorName = fullName;
    } else if (role === 'parent') {
      linkedParentPhone = optionalString(req.body?.parent_phone, 30) || rawIdentifier;
    }

    const userInfo = db
      .prepare(`
        INSERT INTO users (full_name, identifier, role, password_hash, password_salt, linked_student_id, linked_parent_phone, linked_instructor_name, specialty)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        fullName,
        normalizedIdentifier,
        role,
        hash,
        salt,
        linkedStudentId,
        linkedParentPhone,
        linkedInstructorName,
        role === 'teacher' ? specialty : ''
      );

    const newUserId = Number(userInfo.lastInsertRowid);

    if (role === 'parent') {
      const lookup = childCodeOrPhone || linkedParentPhone;
      if (lookup) {
        const matchedChildren = db
          .prepare('SELECT id FROM students WHERE UPPER(parent_code) = ? OR parent_phone = ? OR phone = ?')
          .all(lookup.toUpperCase(), lookup, lookup) as Array<{ id: number }>;

        const linkStmt = db.prepare(`
          INSERT INTO parent_student_links (parent_user_id, student_id)
          VALUES (?, ?)
          ON CONFLICT(parent_user_id, student_id) DO NOTHING
        `);
        for (const ch of matchedChildren) {
          linkStmt.run(newUserId, ch.id);
        }
      }
    }

    db.exec('COMMIT');

    const safeUser = getSafeUserById(newUserId)!;
    const token = issueAccountToken({
      role: safeUser.role,
      userId: safeUser.id,
      fullName: safeUser.full_name,
    });

    res.status(201).json({
      token,
      role: safeUser.role,
      user: safeUser,
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'تعذر إنشاء الحساب الجديد.' });
    void err;
  }
});

// Account Login (Student, Teacher, Parent)
app.post('/api/accounts/login', (req, res) => {
  const rawIdentifier = nonEmptyString(req.body?.identifier, 100);
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

  if (!rawIdentifier || !password) {
    res.status(400).json({ error: 'أدخل الهاتف أو البريد الإلكتروني وكلمة المرور.' });
    return;
  }

  const userRow = db
    .prepare('SELECT * FROM users WHERE LOWER(identifier) = ? LIMIT 1')
    .get(rawIdentifier.toLowerCase()) as
    | (SafeUserRow & { password_hash: string; password_salt: string })
    | undefined;

  if (!userRow || !verifyUserPassword(password, userRow.password_hash, userRow.password_salt)) {
    res.status(401).json({ error: 'بيانات الدخول غير صحيحة.' });
    return;
  }

  const safeUser: SafeUserRow = {
    id: userRow.id,
    full_name: userRow.full_name,
    identifier: userRow.identifier,
    role: userRow.role,
    linked_student_id: userRow.linked_student_id,
    linked_parent_phone: userRow.linked_parent_phone,
    linked_instructor_name: userRow.linked_instructor_name,
    specialty: userRow.specialty,
    created_at: userRow.created_at,
  };

  const token = issueAccountToken({
    role: safeUser.role,
    userId: safeUser.id,
    fullName: safeUser.full_name,
  });

  res.json({
    token,
    role: safeUser.role,
    user: safeUser,
  });
});

// Student Dashboard & Self-service actions
app.get('/api/student/dashboard', requireRole('student'), (_req, res) => {
  const auth = getAuthContext(res);
  const user = auth?.userId ? getSafeUserById(auth.userId) : null;
  if (!user) {
    res.status(404).json({ error: 'الحساب غير موجود.' });
    return;
  }

  let student = user.linked_student_id
    ? (db.prepare('SELECT * FROM students WHERE id = ?').get(user.linked_student_id) as StudentRowForReport | undefined)
    : undefined;

  if (!student) {
    student = db
      .prepare('SELECT * FROM students WHERE phone = ? OR LOWER(name) = ? LIMIT 1')
      .get(user.identifier, user.full_name.toLowerCase()) as StudentRowForReport | undefined;
  }

  const report = student ? buildStudentReport(student) : null;
  const highlights = getHighlights();

  res.json({
    user,
    report,
    courses: highlights.courses,
    liveSessions: highlights.liveSessions,
  });
});

app.post('/api/student/enroll', requireRole('student'), (req, res) => {
  const auth = getAuthContext(res);
  const user = auth?.userId ? getSafeUserById(auth.userId) : null;
  const courseId = positiveInt(req.body?.course_id);

  if (!user || !user.linked_student_id || !courseId) {
    res.status(400).json({ error: 'بيانات التسجيل في الكورس غير مكتملة.' });
    return;
  }

  const course = db
    .prepare('SELECT id, title, price_egp, is_free FROM courses WHERE id = ?')
    .get(courseId) as { id: number; title: string; price_egp: number; is_free: number } | undefined;

  if (!course) {
    res.status(404).json({ error: 'الكورس غير موجود.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const agreedPrice = course.is_free === 1 ? 0 : course.price_egp;

  db.prepare(`
    INSERT INTO enrollments (student_id, course_id, agreed_price, enrolled_at, status)
    VALUES (?, ?, ?, ?, 'active')
    ON CONFLICT(student_id, course_id) DO NOTHING
  `).run(user.linked_student_id, course.id, agreedPrice, today);

  res.status(201).json({ ok: true, course_title: course.title });
});

app.post('/api/student/live-checkin', requireRole('student'), (req, res) => {
  const auth = getAuthContext(res);
  const user = auth?.userId ? getSafeUserById(auth.userId) : null;
  const sessionId = positiveInt(req.body?.session_id);

  if (!user || !user.linked_student_id || !sessionId) {
    res.status(400).json({ error: 'تعذر تحديد الطالب أو الجلسة المباشرة.' });
    return;
  }

  const session = db
    .prepare('SELECT id, live_url FROM sessions WHERE id = ? AND is_live = 1')
    .get(sessionId) as { id: number; live_url: string } | undefined;

  if (!session) {
    res.status(404).json({ error: 'جلسة البث المباشر غير متاحة.' });
    return;
  }

  const now = new Date();
  const checkInTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  db.prepare(`
    INSERT INTO attendance (session_id, student_id, status, check_in_time, check_out_time, note)
    VALUES (?, ?, 'present', ?, '', 'حضور مباشر من داش بورد الطالب')
    ON CONFLICT(session_id, student_id) DO UPDATE SET
      status = 'present',
      check_in_time = excluded.check_in_time,
      note = 'حضور مباشر من داش بورد الطالب'
  `).run(session.id, user.linked_student_id, checkInTime);

  res.json({
    ok: true,
    check_in_time: checkInTime,
    live_url: sanitizeSafeHttpUrl(session.live_url),
  });
});

// Teacher Dashboard
app.get('/api/teacher/dashboard', requireTeacherOrAdmin, (_req, res) => {
  const auth = getAuthContext(res);
  const user = auth?.userId ? getSafeUserById(auth.userId) : null;
  const highlights = getHighlights();
  const courses = getCourseAnalytics();

  const students = db
    .prepare('SELECT id, name, phone, age_group, parent_name, parent_phone, parent_code, join_date, status, notes FROM students ORDER BY id DESC')
    .all() as unknown as StudentRowForReport[];

  const enrollments = db
    .prepare(`
      SELECT e.*, s.name AS student_name, c.title AS course_title
      FROM enrollments e
      JOIN students s ON s.id = e.student_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.id DESC
    `)
    .all();

  const sessions = db
    .prepare(`
      SELECT ses.*, c.title AS course_title, c.instructor
      FROM sessions ses
      JOIN courses c ON c.id = ses.course_id
      ORDER BY ses.session_date DESC, ses.id DESC
    `)
    .all();

  const attendance = db
    .prepare(`
      SELECT a.*, s.name AS student_name, ses.course_id, ses.title AS session_title, ses.session_date
      FROM attendance a
      JOIN students s ON s.id = a.student_id
      JOIN sessions ses ON ses.id = a.session_id
      ORDER BY ses.session_date DESC, a.id DESC
    `)
    .all();

  const exams = db
    .prepare(`
      SELECT e.*, c.title AS course_title
      FROM exams e
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.exam_date DESC, e.id DESC
    `)
    .all();

  const examResults = db
    .prepare(`
      SELECT er.*, s.name AS student_name, e.title AS exam_title, e.max_score, e.passing_score, e.course_id, c.title AS course_title
      FROM exam_results er
      JOIN students s ON s.id = er.student_id
      JOIN exams e ON e.id = er.exam_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY (er.score * 100.0 / e.max_score) DESC, er.id DESC
    `)
    .all();

  const teacherStudents = students.map((st) => ({
    ...st,
    enrollments: (enrollments as Array<{ student_id: number }>).filter((e) => e.student_id === st.id),
    total_agreed: 0,
    total_paid: 0,
    balance_due: 0,
  }));

  res.json({
    user,
    courses,
    students: teacherStudents,
    enrollments,
    sessions,
    attendance,
    exams,
    examResults,
    studentLeaderboard: highlights.studentLeaderboard,
    liveSessions: highlights.liveSessions,
  });
});

// Parent Dashboard & Link Child
app.get('/api/parent/dashboard', requireRole('parent'), (_req, res) => {
  const auth = getAuthContext(res);
  const user = auth?.userId ? getSafeUserById(auth.userId) : null;
  if (!user) {
    res.status(404).json({ error: 'حساب ولي الأمر غير موجود.' });
    return;
  }

  const linkedRows = db
    .prepare(`
      SELECT DISTINCT s.*
      FROM students s
      LEFT JOIN parent_student_links psl ON psl.student_id = s.id AND psl.parent_user_id = ?
      WHERE psl.id IS NOT NULL
         OR (LENGTH(?) > 0 AND s.parent_phone = ?)
      ORDER BY s.id ASC
    `)
    .all(user.id, user.linked_parent_phone, user.linked_parent_phone) as unknown as StudentRowForReport[];

  const reports = linkedRows.map((st) => buildStudentReport(st));
  const highlights = getHighlights();

  res.json({
    user,
    reports,
    liveSessions: highlights.liveSessions,
  });
});

app.post('/api/parent/link-child', requireRole('parent'), (req, res) => {
  const auth = getAuthContext(res);
  const user = auth?.userId ? getSafeUserById(auth.userId) : null;
  const query = nonEmptyString(req.body?.query, 60);

  if (!user || !query) {
    res.status(400).json({ error: 'أدخل كود المتابعة (مثل PAR-101) أو رقم هاتف الطالب المسجل.' });
    return;
  }

  const matched = db
    .prepare('SELECT id, name FROM students WHERE UPPER(parent_code) = ? OR parent_phone = ? OR phone = ?')
    .all(query.toUpperCase(), query, query) as Array<{ id: number; name: string }>;

  if (matched.length === 0) {
    res.status(404).json({ error: 'لم يتم العثور على طالب مسجل بهذا الكود أو الرقم.' });
    return;
  }

  const insertLink = db.prepare(`
    INSERT INTO parent_student_links (parent_user_id, student_id)
    VALUES (?, ?)
    ON CONFLICT(parent_user_id, student_id) DO NOTHING
  `);
  for (const ch of matched) {
    insertLink.run(user.id, ch.id);
  }

  res.json({ ok: true, linked_names: matched.map((m) => m.name) });
});

function sanitizeSafeHttpUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, 300);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

// Public read-only highlights & course catalog
app.get('/api/public/highlights', (_req, res) => {
  res.json(getHighlights());
});

// Public free introductory course enrollment
app.post('/api/public/free-enroll', (req, res) => {
  const courseId = positiveInt(req.body?.course_id);
  const name = nonEmptyString(req.body?.name, 100);
  const phone = nonEmptyString(req.body?.phone, 30);
  const ageGroup = nonEmptyString(req.body?.age_group, 60) || 'طالب جديد';
  const parentPhone = optionalString(req.body?.parent_phone, 30) || phone || '';

  if (!courseId || !name || !phone) {
    res.status(400).json({ error: 'يرجى إدخال الاسم ورقم الهاتف واختيار الكورس المجاني.' });
    return;
  }

  const course = db
    .prepare('SELECT id, title, price_egp, is_free FROM courses WHERE id = ?')
    .get(courseId) as { id: number; title: string; price_egp: number; is_free: number } | undefined;

  if (!course || (course.is_free !== 1 && course.price_egp > 0)) {
    res.status(400).json({ error: 'التسجيل المباشر متاح للكورسات المجانية التعريفية فقط.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const existingStudent = db
    .prepare('SELECT id, name, parent_code FROM students WHERE phone = ? OR parent_phone = ? LIMIT 1')
    .get(phone, phone) as { id: number; name: string; parent_code: string } | undefined;

  let studentId: number;
  let parentCode: string;

  if (existingStudent) {
    studentId = existingStudent.id;
    parentCode = existingStudent.parent_code;
  } else {
    const randNum = Math.floor(100 + Math.random() * 899);
    const countRow = db.prepare('SELECT COALESCE(MAX(id), 100) AS maxId FROM students').get() as { maxId: number };
    parentCode = `PAR-${countRow.maxId + 101}-${randNum}`.slice(0, 14);
    const info = db
      .prepare(`
        INSERT INTO students (name, phone, age_group, parent_name, parent_phone, parent_code, join_date, status, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'تسجيل في كورس مجاني تعريفي')
      `)
      .run(name, phone, ageGroup, `ولي أمر ${name}`, parentPhone, parentCode, today);
    studentId = Number(info.lastInsertRowid);
  }

  db.prepare(`
    INSERT INTO enrollments (student_id, course_id, agreed_price, enrolled_at, status)
    VALUES (?, ?, 0, ?, 'active')
    ON CONFLICT(student_id, course_id) DO NOTHING
  `).run(studentId, course.id, today);

  res.status(201).json({
    ok: true,
    student_name: existingStudent?.name || name,
    parent_code: parentCode,
    course_title: course.title,
  });
});

// Public student live attendance check-in
app.post('/api/public/live-checkin', (req, res) => {
  const sessionId = positiveInt(req.body?.session_id);
  const query = nonEmptyString(req.body?.query, 60);

  if (!sessionId || !query) {
    res.status(400).json({ error: 'أدخل كود المتابعة أو رقم الهاتف لتسجيل حضورك اللايف.' });
    return;
  }

  const session = db
    .prepare('SELECT id, course_id, title, is_live, live_status, live_url FROM sessions WHERE id = ? AND is_live = 1')
    .get(sessionId) as
    | { id: number; course_id: number; title: string; is_live: number; live_status: string; live_url: string }
    | undefined;

  if (!session) {
    res.status(404).json({ error: 'جلسة البث المباشر غير موجودة.' });
    return;
  }

  const normalized = query.toUpperCase();
  const student = db
    .prepare('SELECT id, name, parent_code FROM students WHERE UPPER(parent_code) = ? OR phone = ? OR parent_phone = ? LIMIT 1')
    .get(normalized, query, query) as { id: number; name: string; parent_code: string } | undefined;

  if (!student) {
    res.status(404).json({ error: 'لم يتم العثور على طالب مسجل بهذا الكود أو رقم الهاتف.' });
    return;
  }

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const checkInTime = `${hh}:${mm}`;

  db.prepare(`
    INSERT INTO attendance (session_id, student_id, status, check_in_time, check_out_time, note)
    VALUES (?, ?, 'present', ?, '', 'حضور بث مباشر (لايف)')
    ON CONFLICT(session_id, student_id) DO UPDATE SET
      status = 'present',
      check_in_time = excluded.check_in_time,
      note = 'حضور بث مباشر (لايف)'
  `).run(session.id, student.id, checkInTime);

  res.json({
    ok: true,
    student_name: student.name,
    check_in_time: checkInTime,
    live_url: sanitizeSafeHttpUrl(session.live_url),
  });
});

// Student & Parent portal lookup by exact parent_code, parent_phone, or student phone
app.get('/api/parent-lookup', (req, res) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!rawQuery || rawQuery.length > 60) {
    res.status(400).json({ error: 'أدخل كود المتابعة أو رقم هاتف الطالب أو ولي الأمر المسجل.' });
    return;
  }

  const normalizedCode = rawQuery.toUpperCase();
  const matchedStudents = db
    .prepare(`
      SELECT id, name, age_group, parent_name, parent_phone, parent_code, join_date, status, notes
      FROM students
      WHERE UPPER(parent_code) = ? OR parent_phone = ? OR phone = ?
    `)
    .all(normalizedCode, rawQuery, rawQuery) as Array<{
      id: number;
      name: string;
      age_group: string;
      parent_name: string;
      parent_phone: string;
      parent_code: string;
      join_date: string;
      status: string;
      notes: string;
    }>;

  if (matchedStudents.length === 0) {
    res.status(404).json({ error: 'لم يتم العثور على طالب مرتبط بهذا الكود أو رقم الهاتف.' });
    return;
  }

  const reports = matchedStudents.map((student) =>
    buildStudentReport({
      ...student,
      phone: '',
    })
  );

  res.json({ reports });
});

// Admin Workspace Full Snapshot
app.get('/api/admin/workspace', requireAdmin, (_req, res) => {
  const highlights = getHighlights();
  const courses = getCourseAnalytics();

  const students = db.prepare('SELECT * FROM students ORDER BY id DESC').all() as Array<{
    id: number;
    name: string;
    phone: string;
    age_group: string;
    parent_name: string;
    parent_phone: string;
    parent_code: string;
    join_date: string;
    status: string;
    notes: string;
  }>;

  const enrollments = db
    .prepare(`
      SELECT e.*, s.name AS student_name, c.title AS course_title
      FROM enrollments e
      JOIN students s ON s.id = e.student_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.id DESC
    `)
    .all() as Array<{
      id: number;
      student_id: number;
      course_id: number;
      agreed_price: number;
      enrolled_at: string;
      status: string;
      student_name: string;
      course_title: string;
    }>;

  const payments = db
    .prepare(`
      SELECT p.*, s.name AS student_name, c.title AS course_title
      FROM payments p
      JOIN students s ON s.id = p.student_id
      JOIN courses c ON c.id = p.course_id
      ORDER BY p.payment_date DESC, p.id DESC
    `)
    .all() as Array<{
      id: number;
      student_id: number;
      course_id: number;
      amount_egp: number;
      payment_method: string;
      receipt_no: string;
      payment_date: string;
      notes: string;
      student_name: string;
      course_title: string;
    }>;

  const sessions = db
    .prepare(`
      SELECT ses.*, c.title AS course_title, c.instructor
      FROM sessions ses
      JOIN courses c ON c.id = ses.course_id
      ORDER BY ses.session_date DESC, ses.id DESC
    `)
    .all() as Array<{
      id: number;
      course_id: number;
      session_number: number;
      title: string;
      session_date: string;
      start_time: string;
      end_time: string;
      room_or_link: string;
      status: string;
      notes: string;
      course_title: string;
      instructor: string;
    }>;

  const attendance = db
    .prepare(`
      SELECT a.*, s.name AS student_name, ses.course_id, ses.title AS session_title, ses.session_date
      FROM attendance a
      JOIN students s ON s.id = a.student_id
      JOIN sessions ses ON ses.id = a.session_id
      ORDER BY ses.session_date DESC, a.id DESC
    `)
    .all();

  const exams = db
    .prepare(`
      SELECT e.*, c.title AS course_title
      FROM exams e
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.exam_date DESC, e.id DESC
    `)
    .all();

  const examResults = db
    .prepare(`
      SELECT er.*, s.name AS student_name, e.title AS exam_title, e.max_score, e.passing_score, e.course_id, c.title AS course_title
      FROM exam_results er
      JOIN students s ON s.id = er.student_id
      JOIN exams e ON e.id = er.exam_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY (er.score * 100.0 / e.max_score) DESC, er.id DESC
    `)
    .all();

  const enrichedStudents = students.map((st) => {
    const stEnrollments = enrollments.filter((e) => e.student_id === st.id);
    const stPayments = payments.filter((p) => p.student_id === st.id);
    const totalAgreed = stEnrollments.reduce((sum, e) => sum + e.agreed_price, 0);
    const totalPaid = stPayments.reduce((sum, p) => sum + p.amount_egp, 0);
    return {
      ...st,
      enrollments: stEnrollments,
      total_agreed: totalAgreed,
      total_paid: totalPaid,
      balance_due: Math.max(0, totalAgreed - totalPaid),
    };
  });

  const accounts = db
    .prepare(`
      SELECT id, full_name, identifier, role, linked_student_id, linked_parent_phone, linked_instructor_name, specialty, created_at
      FROM users
      ORDER BY id DESC
    `)
    .all();

  const totalRevenue = payments.reduce((sum, p) => sum + p.amount_egp, 0);
  const totalExpected = enrollments.reduce((sum, e) => sum + e.agreed_price, 0);
  const totalPending = Math.max(0, totalExpected - totalRevenue);

  res.json({
    highlights,
    courses,
    students: enrichedStudents,
    enrollments,
    sessions,
    attendance,
    payments,
    exams,
    examResults,
    accounts,
    financeSummary: {
      totalRevenue,
      totalExpected,
      totalPending,
    },
  });
});

// Courses CRUD
app.post('/api/courses', requireAdmin, (req, res) => {
  const title = nonEmptyString(req.body?.title, 120);
  const category = nonEmptyString(req.body?.category, 80);
  const level = nonEmptyString(req.body?.level, 80);
  const instructor = nonEmptyString(req.body?.instructor, 80);
  const priceEgp = nonNegativeNumber(req.body?.price_egp);
  const sessionsTotal = positiveInt(req.body?.sessions_total);
  const scheduleText = nonEmptyString(req.body?.schedule_text, 120);
  const description = optionalString(req.body?.description, 400);
  const imageUrl = optionalString(req.body?.image_url, 300) || '/src/assets/images/course_python_card_1795429488405.jpg';
  const trackTypeRaw = optionalString(req.body?.track_type, 30);
  const trackType = ['academy', 'school_ict', 'baccalaureate', 'free_intro'].includes(trackTypeRaw)
    ? trackTypeRaw
    : 'academy';
  const languageTrack = optionalString(req.body?.language_track, 40) || 'عربي';
  const isFree = trackType === 'free_intro' || Number(priceEgp) === 0 ? 1 : 0;

  if (!title || !category || !level || !instructor || priceEgp === null || !sessionsTotal || !scheduleText) {
    res.status(400).json({ error: 'يرجى استكمال جميع بيانات الكورس بشكل صحيح.' });
    return;
  }

  const info = db
    .prepare(`
      INSERT INTO courses (title, category, level, instructor, price_egp, sessions_total, schedule_text, image_url, rating, description, track_type, language_track, is_free)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 4.8, ?, ?, ?, ?)
    `)
    .run(
      title,
      category,
      level,
      instructor,
      isFree ? 0 : Math.round(priceEgp),
      sessionsTotal,
      scheduleText,
      imageUrl,
      description,
      trackType,
      languageTrack,
      isFree
    );

  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.put('/api/courses/:id', requireAdmin, (req, res) => {
  const id = positiveInt(req.params.id);
  const title = nonEmptyString(req.body?.title, 120);
  const category = nonEmptyString(req.body?.category, 80);
  const level = nonEmptyString(req.body?.level, 80);
  const instructor = nonEmptyString(req.body?.instructor, 80);
  const priceEgp = nonNegativeNumber(req.body?.price_egp);
  const sessionsTotal = positiveInt(req.body?.sessions_total);
  const scheduleText = nonEmptyString(req.body?.schedule_text, 120);
  const description = optionalString(req.body?.description, 400);
  const trackTypeRaw = optionalString(req.body?.track_type, 30);
  const trackType = ['academy', 'school_ict', 'baccalaureate', 'free_intro'].includes(trackTypeRaw)
    ? trackTypeRaw
    : 'academy';
  const languageTrack = optionalString(req.body?.language_track, 40) || 'عربي';
  const isFree = trackType === 'free_intro' || Number(priceEgp) === 0 ? 1 : 0;

  if (!id || !title || !category || !level || !instructor || priceEgp === null || !sessionsTotal || !scheduleText) {
    res.status(400).json({ error: 'بيانات تحديث الكورس غير مكتملة.' });
    return;
  }

  const result = db
    .prepare(`
      UPDATE courses
      SET title = ?, category = ?, level = ?, instructor = ?, price_egp = ?, sessions_total = ?, schedule_text = ?, description = ?, track_type = ?, language_track = ?, is_free = ?
      WHERE id = ?
    `)
    .run(
      title,
      category,
      level,
      instructor,
      isFree ? 0 : Math.round(priceEgp),
      sessionsTotal,
      scheduleText,
      description,
      trackType,
      languageTrack,
      isFree,
      id
    );

  if (result.changes === 0) {
    res.status(404).json({ error: 'الكورس غير موجود.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/courses/:id', requireAdmin, (req, res) => {
  const id = positiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الكورس غير صالح.' });
    return;
  }
  db.prepare('DELETE FROM courses WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Students CRUD + optional initial enrollment
app.post('/api/students', requireAdmin, (req, res) => {
  const name = nonEmptyString(req.body?.name, 100);
  const phone = nonEmptyString(req.body?.phone, 30);
  const ageGroup = nonEmptyString(req.body?.age_group, 60);
  const parentName = nonEmptyString(req.body?.parent_name, 100);
  const parentPhone = nonEmptyString(req.body?.parent_phone, 30);
  const notes = optionalString(req.body?.notes, 300);
  const courseId = req.body?.course_id ? positiveInt(req.body.course_id) : null;

  if (!name || !phone || !ageGroup || !parentName || !parentPhone) {
    res.status(400).json({ error: 'يرجى إدخال اسم الطالب والهاتف وبيانات ولي الأمر.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const randNum = Math.floor(100 + Math.random() * 899);
  const countRow = db.prepare('SELECT COALESCE(MAX(id), 100) AS maxId FROM students').get() as { maxId: number };
  const parentCode = `PAR-${countRow.maxId + 101}-${randNum}`.slice(0, 14);

  db.exec('BEGIN');
  try {
    const info = db
      .prepare(`
        INSERT INTO students (name, phone, age_group, parent_name, parent_phone, parent_code, join_date, status, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)
      `)
      .run(name, phone, ageGroup, parentName, parentPhone, parentCode, today, notes);

    const studentId = Number(info.lastInsertRowid);

    if (courseId) {
      const course = db.prepare('SELECT id, price_egp FROM courses WHERE id = ?').get(courseId) as
        | { id: number; price_egp: number }
        | undefined;
      if (course) {
        db.prepare(`
          INSERT INTO enrollments (student_id, course_id, agreed_price, enrolled_at, status)
          VALUES (?, ?, ?, ?, 'active')
        `).run(studentId, course.id, course.price_egp, today);
      }
    }

    db.exec('COMMIT');
    res.status(201).json({ id: studentId, parent_code: parentCode });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'تعذر إضافة الطالب.' });
    void err;
  }
});

app.delete('/api/students/:id', requireAdmin, (req, res) => {
  const id = positiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الطالب غير صالح.' });
    return;
  }
  db.prepare('DELETE FROM students WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Enroll student in a course
app.post('/api/enrollments', requireAdmin, (req, res) => {
  const studentId = positiveInt(req.body?.student_id);
  const courseId = positiveInt(req.body?.course_id);
  const customPrice = req.body?.agreed_price !== undefined ? nonNegativeNumber(req.body.agreed_price) : null;

  if (!studentId || !courseId) {
    res.status(400).json({ error: 'يرجى تحديد الطالب والكورس.' });
    return;
  }

  const course = db.prepare('SELECT id, price_egp FROM courses WHERE id = ?').get(courseId) as
    | { id: number; price_egp: number }
    | undefined;
  if (!course) {
    res.status(404).json({ error: 'الكورس غير موجود.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const agreedPrice = customPrice !== null ? Math.round(customPrice) : course.price_egp;

  try {
    const info = db
      .prepare(`
        INSERT INTO enrollments (student_id, course_id, agreed_price, enrolled_at, status)
        VALUES (?, ?, ?, ?, 'active')
      `)
      .run(studentId, courseId, agreedPrice, today);
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  } catch {
    res.status(400).json({ error: 'الطالب مسجل بالفعل في هذا الكورس.' });
  }
});

// Sessions CRUD (Teacher or Admin)
app.post('/api/sessions', requireTeacherOrAdmin, (req, res) => {
  const courseId = positiveInt(req.body?.course_id);
  const sessionNumber = positiveInt(req.body?.session_number);
  const title = nonEmptyString(req.body?.title, 150);
  const sessionDate = nonEmptyString(req.body?.session_date, 20);
  const startTime = nonEmptyString(req.body?.start_time, 10);
  const endTime = nonEmptyString(req.body?.end_time, 10);
  const roomOrLink = nonEmptyString(req.body?.room_or_link, 120);
  const notes = optionalString(req.body?.notes, 300);
  const isLive = req.body?.is_live ? 1 : 0;
  const liveStatusRaw = optionalString(req.body?.live_status, 20);
  const liveStatus = ['live_now', 'upcoming', 'ended'].includes(liveStatusRaw) ? liveStatusRaw : 'upcoming';
  const liveUrl = isLive ? sanitizeSafeHttpUrl(req.body?.live_url) || 'https://meet.jit.si/im-a-coder-live-room' : '';

  if (!courseId || !sessionNumber || !title || !sessionDate || !startTime || !endTime || !roomOrLink) {
    res.status(400).json({ error: 'يرجى استكمال بيانات السيشن.' });
    return;
  }

  const info = db
    .prepare(`
      INSERT INTO sessions (course_id, session_number, title, session_date, start_time, end_time, room_or_link, status, notes, is_live, live_status, live_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?)
    `)
    .run(courseId, sessionNumber, title, sessionDate, startTime, endTime, roomOrLink, notes, isLive, liveStatus, liveUrl);

  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.patch('/api/sessions/:id/live', requireTeacherOrAdmin, (req, res) => {
  const id = positiveInt(req.params.id);
  const liveStatus = req.body?.live_status;
  if (!id || !['live_now', 'upcoming', 'ended'].includes(liveStatus)) {
    res.status(400).json({ error: 'حالة البث المباشر غير صالحة.' });
    return;
  }
  const liveUrl = sanitizeSafeHttpUrl(req.body?.live_url);
  if (liveUrl) {
    db.prepare('UPDATE sessions SET is_live = 1, live_status = ?, live_url = ? WHERE id = ?').run(liveStatus, liveUrl, id);
  } else {
    db.prepare('UPDATE sessions SET is_live = 1, live_status = ? WHERE id = ?').run(liveStatus, id);
  }
  res.json({ ok: true });
});

app.patch('/api/sessions/:id', requireTeacherOrAdmin, (req, res) => {
  const id = positiveInt(req.params.id);
  const status = req.body?.status;
  if (!id || (status !== 'scheduled' && status !== 'completed' && status !== 'cancelled')) {
    res.status(400).json({ error: 'حالة السيشن غير صالحة.' });
    return;
  }
  db.prepare('UPDATE sessions SET status = ? WHERE id = ?').run(status, id);
  res.json({ ok: true });
});

app.delete('/api/sessions/:id', requireTeacherOrAdmin, (req, res) => {
  const id = positiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف السيشن غير صالح.' });
    return;
  }
  db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Attendance bulk save (check-in / check-out / absence)
app.post('/api/attendance/bulk', requireTeacherOrAdmin, (req, res) => {
  const sessionId = positiveInt(req.body?.session_id);
  const records = Array.isArray(req.body?.records) ? req.body.records : null;

  if (!sessionId || !records) {
    res.status(400).json({ error: 'بيانات الحضور والانصراف غير صالحة.' });
    return;
  }

  const upsert = db.prepare(`
    INSERT INTO attendance (session_id, student_id, status, check_in_time, check_out_time, note)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_id, student_id) DO UPDATE SET
      status = excluded.status,
      check_in_time = excluded.check_in_time,
      check_out_time = excluded.check_out_time,
      note = excluded.note
  `);

  db.exec('BEGIN');
  try {
    for (const rec of records) {
      const studentId = positiveInt(rec?.student_id);
      const status = rec?.status;
      if (!studentId || (status !== 'present' && status !== 'late' && status !== 'absent')) {
        continue;
      }
      const checkIn = status === 'absent' ? '' : optionalString(rec?.check_in_time, 10);
      const checkOut = status === 'absent' ? '' : optionalString(rec?.check_out_time, 10);
      const note = optionalString(rec?.note, 200);
      upsert.run(sessionId, studentId, status, checkIn, checkOut, note);
    }
    db.prepare("UPDATE sessions SET status = 'completed' WHERE id = ? AND status = 'scheduled'").run(sessionId);
    db.exec('COMMIT');
    res.json({ ok: true });
  } catch {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'تعذر حفظ سجل الحضور والانصراف.' });
  }
});

// Payments CRUD
app.post('/api/payments', requireAdmin, (req, res) => {
  const studentId = positiveInt(req.body?.student_id);
  const courseId = positiveInt(req.body?.course_id);
  const amountEgp = positiveInt(req.body?.amount_egp);
  const method = req.body?.payment_method;
  const paymentDate = nonEmptyString(req.body?.payment_date, 20) || new Date().toISOString().slice(0, 10);
  const notes = optionalString(req.body?.notes, 200);

  const validMethods = new Set(['cash', 'vodafone_cash', 'instapay', 'bank_transfer']);
  if (!studentId || !courseId || !amountEgp || typeof method !== 'string' || !validMethods.has(method)) {
    res.status(400).json({ error: 'يرجى التحقق من بيانات الدفع والمبلغ وطريقة السداد.' });
    return;
  }

  const count = db.prepare('SELECT COUNT(*) AS cnt FROM payments').get() as { cnt: number };
  const receiptNo = `REC-2026-${String(count.cnt + 1).padStart(3, '0')}`;

  const info = db
    .prepare(`
      INSERT INTO payments (student_id, course_id, amount_egp, payment_method, receipt_no, payment_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(studentId, courseId, amountEgp, method, receiptNo, paymentDate, notes);

  res.status(201).json({ id: Number(info.lastInsertRowid), receipt_no: receiptNo });
});

app.delete('/api/payments/:id', requireAdmin, (req, res) => {
  const id = positiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الإيصال غير صالح.' });
    return;
  }
  db.prepare('DELETE FROM payments WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Exams & Exam Results (Teacher or Admin)
app.post('/api/exams', requireTeacherOrAdmin, (req, res) => {
  const courseId = positiveInt(req.body?.course_id);
  const title = nonEmptyString(req.body?.title, 140);
  const examDate = nonEmptyString(req.body?.exam_date, 20);
  const maxScore = positiveInt(req.body?.max_score);
  const passingScore = nonNegativeNumber(req.body?.passing_score);

  if (!courseId || !title || !examDate || !maxScore || passingScore === null || passingScore > maxScore) {
    res.status(400).json({ error: 'بيانات الامتحان غير مكتملة أو درجة النجاح أكبر من الدرجة النهائية.' });
    return;
  }

  const info = db
    .prepare(`
      INSERT INTO exams (course_id, title, exam_date, max_score, passing_score)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(courseId, title, examDate, maxScore, Math.round(passingScore));

  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.post('/api/exam-results', requireTeacherOrAdmin, (req, res) => {
  const examId = positiveInt(req.body?.exam_id);
  const studentId = positiveInt(req.body?.student_id);
  const score = nonNegativeNumber(req.body?.score);
  const evalRating = positiveInt(req.body?.evaluation_rating);
  const feedback = optionalString(req.body?.teacher_feedback, 300);

  if (!examId || !studentId || score === null || !evalRating || evalRating < 1 || evalRating > 5) {
    res.status(400).json({ error: 'يرجى إدخال درجة صالحة وتقييم من 1 إلى 5.' });
    return;
  }

  const exam = db.prepare('SELECT max_score FROM exams WHERE id = ?').get(examId) as { max_score: number } | undefined;
  if (!exam || score > exam.max_score) {
    res.status(400).json({ error: 'الدرجة المدخلة تتجاوز الدرجة النهائية للامتحان.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO exam_results (exam_id, student_id, score, evaluation_rating, teacher_feedback, evaluated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(exam_id, student_id) DO UPDATE SET
      score = excluded.score,
      evaluation_rating = excluded.evaluation_rating,
      teacher_feedback = excluded.teacher_feedback,
      evaluated_at = excluded.evaluated_at
  `).run(examId, studentId, score, evalRating, feedback, today);

  res.json({ ok: true });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*splat', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`i'm a coder server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
