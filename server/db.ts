import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'im-a-coder.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      passcode_hash TEXT NOT NULL,
      passcode_salt TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      level TEXT NOT NULL,
      instructor TEXT NOT NULL,
      price_egp INTEGER NOT NULL CHECK (price_egp >= 0),
      sessions_total INTEGER NOT NULL CHECK (sessions_total > 0),
      schedule_text TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      rating REAL NOT NULL DEFAULT 4.8,
      description TEXT NOT NULL DEFAULT '',
      track_type TEXT NOT NULL DEFAULT 'academy',
      language_track TEXT NOT NULL DEFAULT 'عربي',
      is_free INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      age_group TEXT NOT NULL,
      parent_name TEXT NOT NULL,
      parent_phone TEXT NOT NULL,
      parent_code TEXT NOT NULL UNIQUE,
      join_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'graduated')),
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      agreed_price INTEGER NOT NULL CHECK (agreed_price >= 0),
      enrolled_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dropped')),
      UNIQUE (student_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      session_number INTEGER NOT NULL CHECK (session_number > 0),
      title TEXT NOT NULL,
      session_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      room_or_link TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
      notes TEXT NOT NULL DEFAULT '',
      is_live INTEGER NOT NULL DEFAULT 0,
      live_status TEXT NOT NULL DEFAULT 'upcoming',
      live_url TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('present', 'late', 'absent')),
      check_in_time TEXT NOT NULL DEFAULT '',
      check_out_time TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      UNIQUE (session_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      amount_egp INTEGER NOT NULL CHECK (amount_egp > 0),
      payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'vodafone_cash', 'instapay', 'bank_transfer')),
      receipt_no TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      exam_date TEXT NOT NULL,
      max_score INTEGER NOT NULL CHECK (max_score > 0),
      passing_score INTEGER NOT NULL CHECK (passing_score >= 0)
    );

    CREATE TABLE IF NOT EXISTS exam_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      score REAL NOT NULL CHECK (score >= 0),
      evaluation_rating INTEGER NOT NULL CHECK (evaluation_rating BETWEEN 1 AND 5),
      teacher_feedback TEXT NOT NULL DEFAULT '',
      evaluated_at TEXT NOT NULL,
      UNIQUE (exam_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      identifier TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'parent')),
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      linked_student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
      linked_parent_phone TEXT NOT NULL DEFAULT '',
      linked_instructor_name TEXT NOT NULL DEFAULT '',
      specialty TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS parent_student_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (parent_user_id, student_id)
    );
  `);

  ensureColumn('courses', 'track_type', "TEXT NOT NULL DEFAULT 'academy'");
  ensureColumn('courses', 'language_track', "TEXT NOT NULL DEFAULT 'عربي'");
  ensureColumn('courses', 'is_free', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('sessions', 'is_live', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('sessions', 'live_status', "TEXT NOT NULL DEFAULT 'upcoming'");
  ensureColumn('sessions', 'live_url', "TEXT NOT NULL DEFAULT ''");
}

function ensureColumn(table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

function seedSpecialCurriculaAndLive(): void {
  const hasSchoolIct = db
    .prepare("SELECT COUNT(*) AS cnt FROM courses WHERE track_type = 'school_ict'")
    .get() as { cnt: number };

  if (hasSchoolIct.cnt === 0) {
    db.exec('BEGIN');
    try {
      const insertSpecialCourse = db.prepare(`
        INSERT INTO courses (title, category, level, instructor, price_egp, sessions_total, schedule_text, image_url, rating, description, track_type, language_track, is_free)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const ict1 = Number(
        insertSpecialCourse.run(
          'منهج ICT للمدارس - المرحلة الابتدائية',
          'منهج ICT للمدارس',
          'رابع وخامس وسادس ابتدائي',
          'م. نورهان عادل',
          950,
          12,
          'الجمعة والأحد · 4:00 م (أونلاين وحضوري)',
          '/src/assets/images/egyptian_junior_coders_1795430142774.jpg',
          4.9,
          'شرح تفاعلي كامل لمادة تكنولوجيا المعلومات والاتصالات ICT للمدارس العربي واللغات مع تدريبات عملية وامتحانات أسبوعية.',
          'school_ict',
          'عربي ولغات',
          0
        ).lastInsertRowid
      );

      const ict2 = Number(
        insertSpecialCourse.run(
          'منهج ICT والبرمجة للمرحلة الإعدادية',
          'منهج ICT للمدارس',
          'الأول والثاني الإعدادي',
          'م. أحمد طارق',
          1150,
          14,
          'السبت والثلاثاء · 4:00 م',
          '/src/assets/images/course_python_card_1795429488405.jpg',
          4.85,
          'تغطية كاملة لمنهج ICT الإعدادي وتصميم المواقع البسيطة ومفاهيم الشبكات وأمن المعلومات.',
          'school_ict',
          'عربي ولغات',
          0
        ).lastInsertRowid
      );

      const bacAr = Number(
        insertSpecialCourse.run(
          'برمجة والذكاء الاصطناعي - بكالوريا (الشعبة العربية)',
          'برمجة البكالوريا',
          'الثانوية العامة / البكالوريا المصرية',
          'د. كريم حسني',
          1450,
          16,
          'الإثنين والخميس · 5:00 م',
          '/src/assets/images/course_ai_card_1795429487879.jpg',
          4.95,
          'شرح منهج البرمجة والذكاء الاصطناعي المقرر للبكالوريا المصرية باللغة العربية مع تطبيقات بايثون وبنك أسئلة شامل.',
          'baccalaureate',
          'عربي',
          0
        ).lastInsertRowid
      );

      const bacEn = Number(
        insertSpecialCourse.run(
          'Baccalaureate Programming & AI Track',
          'برمجة البكالوريا',
          'مدارس اللغات والتجريبي',
          'م. سارة المنياوي',
          1600,
          16,
          'الأحد والأربعاء · 5:00 م',
          '/src/assets/images/course_web_card_1795429488275.jpg',
          4.9,
          'شرح منهج البرمجة والذكاء الاصطناعي لطلاب مدارس اللغات بالإنجليزية مع حل نماذج الاختبارات العملية.',
          'baccalaureate',
          'لغات (English)',
          0
        ).lastInsertRowid
      );

      const free1 = Number(
        insertSpecialCourse.run(
          'كورس تعريفي مجاني: مدخل البرمجة ومنهج ICT',
          'كورسات مجانية تعريفية',
          'مفتوح للجميع (مبتدىء)',
          'م. نورهان عادل',
          0,
          4,
          'السبت · 8:00 م (بث مباشر)',
          '/src/assets/images/egyptian_coding_hero_1795430143924.jpg',
          4.9,
          'دورة مجانية تأسيسية للتعرف على عالم البرمجة، خريطة التعلم المناسبة لعمرك، ونموذج عملي من منهج ICT.',
          'free_intro',
          'عربي ولغات',
          1
        ).lastInsertRowid
      );

      const free2 = Number(
        insertSpecialCourse.run(
          'ورشة مجانية: تأسيس برمجة البكالوريا وحل المشكلات',
          'كورسات مجانية تعريفية',
          'طلاب البكالوريا (عربي ولغات)',
          'د. كريم حسني',
          0,
          3,
          'الثلاثاء · 8:30 م (بث مباشر)',
          '/src/assets/images/course_python_card_1795429488405.jpg',
          4.95,
          'مراجعة مجانية لأساسيات التفكير الخوارزمي وبايثون المقررة في منهج البكالوريا مع بث مباشر للأسئلة.',
          'free_intro',
          'عربي ولغات',
          1
        ).lastInsertRowid
      );

      const insertLiveSession = db.prepare(`
        INSERT INTO sessions (course_id, session_number, title, session_date, start_time, end_time, room_or_link, status, notes, is_live, live_status, live_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, 1, ?, ?)
      `);

      insertLiveSession.run(
        free1,
        1,
        'البث المباشر التعريفي: كيف تبدأ البرمجة ومنهج ICT؟',
        '2026-11-23',
        '20:00',
        '21:30',
        'بث مباشر · غرفة i\'m a coder Live',
        'مفتوح لجميع الطلبة وأولياء الأمور مع تسجيل حضور فوري',
        'live_now',
        'https://meet.jit.si/im-a-coder-free-ict-live'
      );

      insertLiveSession.run(
        bacAr,
        1,
        'حصة لايف: شرح الخوارزميات وبايثون لمنهج البكالوريا',
        '2026-11-24',
        '17:00',
        '19:00',
        'بث مباشر · غرفة البكالوريا',
        'مراجعة شاملة وتطبيق عملي مباشر',
        'upcoming',
        'https://meet.jit.si/im-a-coder-baccalaureate-live'
      );

      insertLiveSession.run(
        ict1,
        1,
        'حصة لايف: مراجعة عملي ICT للمدارس (عربي ولغات)',
        '2026-11-25',
        '16:00',
        '17:30',
        'بث مباشر · غرفة المدارس',
        'تطبيق على أسئلة المنهج العملي',
        'upcoming',
        'https://meet.jit.si/im-a-coder-school-ict-live'
      );

      void ict2;
      void bacEn;
      void free2;
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}

export function seedIfEmpty(): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM courses').get() as { count: number };
  if (row.count > 0) {
    db.prepare(
      "UPDATE courses SET image_url = '/src/assets/images/egyptian_junior_coders_1795430142774.jpg' WHERE image_url = '/src/assets/images/academy_hero_banner_1795429489107.jpg'"
    ).run();
    seedSpecialCurriculaAndLive();
    return;
  }

  db.exec('BEGIN');
  try {
    const insertCourse = db.prepare(`
      INSERT INTO courses (title, category, level, instructor, price_egp, sessions_total, schedule_text, image_url, rating, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const c1 = Number(
      insertCourse.run(
        'بايثون للبرمجة وتحليل البيانات',
        'لغات البرمجة',
        'مبتدئ - متوسط',
        'م. أحمد طارق',
        2400,
        16,
        'السبت والثلاثاء · 5:00 م',
        '/src/assets/images/course_python_card_1795429488405.jpg',
        4.9,
        'تأسيس عملي شامل في بايثون، هياكل البيانات، وأتمتة المهام وبناء مشاريع حقيقية.'
      ).lastInsertRowid
    );

    const c2 = Number(
      insertCourse.run(
        'تطوير تطبيقات الويب Full-Stack',
        'تطوير الويب',
        'متوسط - متقدم',
        'م. سارة المنياوي',
        3200,
        20,
        'الأحد والأربعاء · 6:30 م',
        '/src/assets/images/course_web_card_1795429488275.jpg',
        4.85,
        'بناء مواقع وتطبيقات متكاملة باستخدام React وTypeScript وNode.js وقواعد البيانات.'
      ).lastInsertRowid
    );

    const c3 = Number(
      insertCourse.run(
        'الذكاء الاصطناعي والخوارزميات',
        'الذكاء الاصطناعي',
        'متقدم',
        'د. كريم حسني',
        2800,
        14,
        'الإثنين والخميس · 7:00 م',
        '/src/assets/images/course_ai_card_1795429487879.jpg',
        4.95,
        'تعلم التفكير الخوارزمي، نماذج التعلم الآلي، وتطبيقات الذكاء الاصطناعي العملية.'
      ).lastInsertRowid
    );

    const c4 = Number(
      insertCourse.run(
        'أساسيات البرمجة للناشئين',
        'برمجة الأطفال والناشئين',
        'ناشئين (10-15 سنة)',
        'م. نورهان عادل',
        1650,
        12,
        'الجمعة والسبت · 2:00 م',
        '/src/assets/images/egyptian_junior_coders_1795430142774.jpg',
        4.75,
        'مدخل تفاعلي لبناء الألعاب والمنطق البرمجي خطوة بخطوة ببيئة مشجعة.'
      ).lastInsertRowid
    );

    const insertStudent = db.prepare(`
      INSERT INTO students (name, phone, age_group, parent_name, parent_phone, parent_code, join_date, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const s1 = Number(insertStudent.run('يوسف محمود الشريف', '01012345601', '17 سنة · ثانوي', 'محمود الشريف', '01098765401', 'PAR-101', '2026-09-05', 'active', 'متميز في حل المسائل الخوارزمية').lastInsertRowid);
    const s2 = Number(insertStudent.run('مريم خالد إبراهيم', '01122334402', '19 سنة · جامعة', 'خالد إبراهيم', '01155667702', 'PAR-102', '2026-09-08', 'active', 'تصميم واجهات منظم والتزام كامل').lastInsertRowid);
    const s3 = Number(insertStudent.run('عمر حسام الدين', '01233445503', '14 سنة · إعدادي', 'حسام الدين علي', '01244556603', 'PAR-103', '2026-09-10', 'active', 'يحتاج متابعة في الواجبات الأسبوعية').lastInsertRowid);
    const s4 = Number(insertStudent.run('سلمى وائل فؤاد', '01544556604', '16 سنة · ثانوي', 'وائل فؤاد', '01577889904', 'PAR-104', '2026-09-12', 'active', 'أعلى تقييم في مشاريع الويب').lastInsertRowid);
    const s5 = Number(insertStudent.run('زياد مصطفى حسن', '01055667705', '18 سنة · جامعة', 'مصطفى حسن', '01066778805', 'PAR-105', '2026-09-15', 'active', 'مهتم بمسار الذكاء الاصطناعي').lastInsertRowid);
    const s6 = Number(insertStudent.run('جنى أيمن فاروق', '01166778806', '13 سنة · إعدادي', 'أيمن فاروق', '01177889906', 'PAR-106', '2026-09-18', 'active', 'سريعة الاستيعاب ومتعاونة').lastInsertRowid);
    const s7 = Number(insertStudent.run('أدهم تامر نبيل', '01277889907', '20 سنة · جامعة', 'تامر نبيل', '01288990007', 'PAR-107', '2026-09-20', 'active', 'متغيب مرتين هذا الشهر').lastInsertRowid);
    const s8 = Number(insertStudent.run('هنا سامح رشدي', '01088990008', '17 سنة · ثانوي', 'سامح رشدي', '01099001108', 'PAR-108', '2026-09-22', 'active', 'التزام ممتاز وحضور مبكر').lastInsertRowid);

    const insertEnrollment = db.prepare(`
      INSERT INTO enrollments (student_id, course_id, agreed_price, enrolled_at, status)
      VALUES (?, ?, ?, ?, 'active')
    `);

    insertEnrollment.run(s1, c1, 2400, '2026-09-05');
    insertEnrollment.run(s1, c3, 2800, '2026-10-01');
    insertEnrollment.run(s2, c2, 3200, '2026-09-08');
    insertEnrollment.run(s2, c1, 2400, '2026-09-15');
    insertEnrollment.run(s3, c4, 1650, '2026-09-10');
    insertEnrollment.run(s4, c2, 3200, '2026-09-12');
    insertEnrollment.run(s5, c3, 2800, '2026-09-15');
    insertEnrollment.run(s5, c1, 2400, '2026-09-20');
    insertEnrollment.run(s6, c4, 1650, '2026-09-18');
    insertEnrollment.run(s7, c2, 3200, '2026-09-20');
    insertEnrollment.run(s8, c1, 2400, '2026-09-22');
    insertEnrollment.run(s8, c3, 2800, '2026-10-05');

    const insertSession = db.prepare(`
      INSERT INTO sessions (course_id, session_number, title, session_date, start_time, end_time, room_or_link, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const ses1 = Number(insertSession.run(c1, 1, 'المتغيرات والشروط والحلقات في Python', '2026-11-14', '17:00', '19:00', 'قاعة A1 · المعمل الرئيسي', 'completed', 'تم تسليم شيت التطبيقات الأول').lastInsertRowid);
    const ses2 = Number(insertSession.run(c1, 2, 'الدوال والقوائم والقواميس', '2026-11-17', '17:00', '19:00', 'قاعة A1 · المعمل الرئيسي', 'completed', 'تطبيق عملي على تحليل درجات الطلاب').lastInsertRowid);
    const ses3 = Number(insertSession.run(c1, 3, 'التعامل مع الملفات وواجهات API', '2026-11-24', '17:00', '19:00', 'قاعة A1 · المعمل الرئيسي', 'scheduled', 'سيشن قادم - تجهيز اللابتوب').lastInsertRowid);

    const ses4 = Number(insertSession.run(c2, 1, 'أساسيات React والمكونات التفاعلية', '2026-11-15', '18:30', '20:30', 'قاعة B2 · الدور الثاني', 'completed', 'بناء لوحة مهام متجاوبة').lastInsertRowid);
    const ses5 = Number(insertSession.run(c2, 2, 'إدارة الحالة والربط مع Express API', '2026-11-18', '18:30', '20:30', 'قاعة B2 · الدور الثاني', 'completed', 'اختبار عملي سريع في نهاية السيشن').lastInsertRowid);
    const ses6 = Number(insertSession.run(c2, 3, 'قواعد البيانات SQLite والنشر على السيرفر', '2026-11-25', '18:30', '20:30', 'قاعة B2 · الدور الثاني', 'scheduled', 'مراجعة مشروع التخرج').lastInsertRowid);

    const ses7 = Number(insertSession.run(c3, 1, 'مقدمة التعلم الآلي وتجهيز البيانات', '2026-11-16', '19:00', '21:00', 'أونلاين · Zoom Pro', 'completed', 'حضور 100% ومناقشة متميزة').lastInsertRowid);
    const ses8 = Number(insertSession.run(c3, 2, 'خوارزميات التصنيف والتنبؤ', '2026-11-19', '19:00', '21:00', 'أونلاين · Zoom Pro', 'completed', 'تقييم نماذج الطلاب').lastInsertRowid);

    const ses9 = Number(insertSession.run(c4, 1, 'بناء أول لعبة تفاعلية بالمنطق البرمجي', '2026-11-15', '14:00', '16:00', 'قاعة Kids Lab', 'completed', 'تفاعل رائع من الطلبة').lastInsertRowid);
    const ses10 = Number(insertSession.run(c4, 2, 'الحركة والاصطدامات والنقاط', '2026-11-21', '14:00', '16:00', 'قاعة Kids Lab', 'completed', 'عرض مشاريع مصغرة').lastInsertRowid);

    const insertAtt = db.prepare(`
      INSERT INTO attendance (session_id, student_id, status, check_in_time, check_out_time, note)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    // Course 1 sessions (high attendance!)
    insertAtt.run(ses1, s1, 'present', '16:52', '19:05', 'حضور مبكر ومشاركة ممتازة');
    insertAtt.run(ses1, s2, 'present', '16:58', '19:02', '');
    insertAtt.run(ses1, s5, 'present', '17:00', '19:00', '');
    insertAtt.run(ses1, s8, 'present', '16:50', '19:04', '');

    insertAtt.run(ses2, s1, 'present', '16:55', '19:03', '');
    insertAtt.run(ses2, s2, 'present', '16:57', '19:00', '');
    insertAtt.run(ses2, s5, 'late', '17:18', '19:02', 'تأخر 18 دقيقة');
    insertAtt.run(ses2, s8, 'present', '16:48', '19:05', '');

    // Course 2 sessions
    insertAtt.run(ses4, s2, 'present', '18:25', '20:32', '');
    insertAtt.run(ses4, s4, 'present', '18:28', '20:35', 'تسليم المشروع قبل الموعد');
    insertAtt.run(ses4, s7, 'absent', '', '', 'غياب بعذر');

    insertAtt.run(ses5, s2, 'present', '18:26', '20:30', '');
    insertAtt.run(ses5, s4, 'present', '18:29', '20:34', '');
    insertAtt.run(ses5, s7, 'absent', '', '', 'غياب بدون إبلاغ مسبق');

    // Course 3 sessions (100% attendance!)
    insertAtt.run(ses7, s1, 'present', '18:55', '21:02', '');
    insertAtt.run(ses7, s5, 'present', '18:58', '21:00', '');
    insertAtt.run(ses7, s8, 'present', '18:54', '21:05', '');

    insertAtt.run(ses8, s1, 'present', '18:56', '21:04', '');
    insertAtt.run(ses8, s5, 'present', '18:57', '21:01', '');
    insertAtt.run(ses8, s8, 'present', '18:52', '21:05', '');

    // Course 4 sessions
    insertAtt.run(ses9, s3, 'present', '13:58', '16:00', '');
    insertAtt.run(ses9, s6, 'present', '13:55', '16:02', '');
    insertAtt.run(ses10, s3, 'absent', '', '', 'ظروف عائلية');
    insertAtt.run(ses10, s6, 'present', '13:54', '16:05', 'مشاركة متميزة');

    // Payments
    const insertPayment = db.prepare(`
      INSERT INTO payments (student_id, course_id, amount_egp, payment_method, receipt_no, payment_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertPayment.run(s1, c1, 2400, 'instapay', 'REC-2026-001', '2026-09-05', 'سداد كامل قيمة كورس بايثون');
    insertPayment.run(s1, c3, 2800, 'vodafone_cash', 'REC-2026-014', '2026-10-01', 'سداد كامل كورس الذكاء الاصطناعي');
    insertPayment.run(s2, c2, 2000, 'instapay', 'REC-2026-003', '2026-09-08', 'دفعة أولى');
    insertPayment.run(s2, c2, 1200, 'cash', 'REC-2026-019', '2026-10-12', 'استكمال باقي الاشتراك');
    insertPayment.run(s2, c1, 2400, 'instapay', 'REC-2026-008', '2026-09-15', 'سداد كامل');
    insertPayment.run(s3, c4, 1000, 'cash', 'REC-2026-005', '2026-09-10', 'دفعة أولى ومتبقي 650 ج.م');
    insertPayment.run(s4, c2, 3200, 'bank_transfer', 'REC-2026-007', '2026-09-12', 'تحويل بنكي كامل');
    insertPayment.run(s5, c3, 1800, 'vodafone_cash', 'REC-2026-011', '2026-09-15', 'دفعة أولى ومتبقي 1000 ج.م');
    insertPayment.run(s5, c1, 2400, 'cash', 'REC-2026-012', '2026-09-20', 'سداد كامل');
    insertPayment.run(s6, c4, 1650, 'instapay', 'REC-2026-015', '2026-09-18', 'سداد كامل');
    insertPayment.run(s7, c2, 1200, 'cash', 'REC-2026-017', '2026-09-20', 'دفعة مقدمة - متأخر سداد الباقي');
    insertPayment.run(s8, c1, 2400, 'vodafone_cash', 'REC-2026-020', '2026-09-22', 'سداد كامل');
    insertPayment.run(s8, c3, 2000, 'instapay', 'REC-2026-022', '2026-10-05', 'دفعة أولى ومتبقي 800 ج.م');

    // Exams & results
    const insertExam = db.prepare(`
      INSERT INTO exams (course_id, title, exam_date, max_score, passing_score)
      VALUES (?, ?, ?, ?, ?)
    `);

    const ex1 = Number(insertExam.run(c1, 'اختبار منتصف مسار بايثون العملي', '2026-11-17', 100, 60).lastInsertRowid);
    const ex2 = Number(insertExam.run(c2, 'تقييم تطبيق الويب المتكامل الأول', '2026-11-18', 100, 60).lastInsertRowid);
    const ex3 = Number(insertExam.run(c3, 'امتحان الخوارزميات ونماذج البيانات', '2026-11-19', 100, 65).lastInsertRowid);
    const ex4 = Number(insertExam.run(c4, 'تحدي المنطق وبناء الألعاب', '2026-11-21', 50, 30).lastInsertRowid);

    const insertResult = db.prepare(`
      INSERT INTO exam_results (exam_id, student_id, score, evaluation_rating, teacher_feedback, evaluated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertResult.run(ex1, s1, 98, 5, 'أداء استثنائي في كتابة الكود النظيف وسرعة الحل', '2026-11-17');
    insertResult.run(ex1, s8, 94, 5, 'منظمة جداً وفهم عميق لهياكل البيانات', '2026-11-17');
    insertResult.run(ex1, s2, 91, 5, 'ممتازة وتطبيق عملي دقيق', '2026-11-17');
    insertResult.run(ex1, s5, 85, 4, 'جيد جداً، يحتاج تركيزاً أكبر في معالجة الأخطاء', '2026-11-17');

    insertResult.run(ex2, s4, 96, 5, 'أفضل مشروع واجهة مستخدم في المجموعة', '2026-11-18');
    insertResult.run(ex2, s2, 92, 5, 'ربط احترافي بين الواجهة والخادم', '2026-11-18');
    insertResult.run(ex2, s7, 68, 3, 'يحتاج مراجعة الدروس السابقة والالتزام بالحضور', '2026-11-18');

    insertResult.run(ex3, s1, 97, 5, 'تفكير تحليلي رائع ونتائج نموذج دقيقة', '2026-11-19');
    insertResult.run(ex3, s8, 93, 5, 'فهم ممتاز للخوارزميات', '2026-11-19');
    insertResult.run(ex3, s5, 89, 4, 'تحسن ملحوظ في بناء النماذج', '2026-11-19');

    insertResult.run(ex4, s6, 48, 5, 'مبدعة في تصميم مراحل اللعبة', '2026-11-21');
    insertResult.run(ex4, s3, 39, 4, 'أفكار جميلة ويحتاج ممارسة إضافية', '2026-11-21');

    // Suppress unused variable warning for scheduled sessions
    void ses3;
    void ses6;

    db.exec('COMMIT');
    seedSpecialCurriculaAndLive();
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export interface CourseAnalytics {
  id: number;
  title: string;
  category: string;
  level: string;
  instructor: string;
  price_egp: number;
  sessions_total: number;
  schedule_text: string;
  image_url: string;
  rating: number;
  description: string;
  track_type: string;
  language_track: string;
  is_free: number;
  is_active: number;
  enrolled_count: number;
  sessions_completed: number;
  attendance_rate: number;
  present_marks: number;
  total_marks: number;
  avg_exam_pct: number;
  total_collected_egp: number;
  composite_score: number;
}

export interface StudentRank {
  id: number;
  name: string;
  age_group: string;
  primary_course: string;
  avg_exam_pct: number;
  attendance_rate: number;
  avg_evaluation: number;
  smart_score: number;
  exams_taken: number;
}

export interface TopExamScorer {
  result_id: number;
  student_id: number;
  student_name: string;
  course_title: string;
  exam_title: string;
  exam_date: string;
  score: number;
  max_score: number;
  percentage: number;
  evaluation_rating: number;
  teacher_feedback: string;
}

export function getCourseAnalytics(): CourseAnalytics[] {
  const courses = db
    .prepare('SELECT * FROM courses ORDER BY id ASC')
    .all() as Array<Omit<CourseAnalytics, 'enrolled_count' | 'sessions_completed' | 'attendance_rate' | 'present_marks' | 'total_marks' | 'avg_exam_pct' | 'total_collected_egp' | 'composite_score'>>;

  return courses.map((course) => {
    const enrolled = db
      .prepare("SELECT COUNT(*) AS cnt FROM enrollments WHERE course_id = ? AND status = 'active'")
      .get(course.id) as { cnt: number };

    const completedSess = db
      .prepare("SELECT COUNT(*) AS cnt FROM sessions WHERE course_id = ? AND status = 'completed'")
      .get(course.id) as { cnt: number };

    const attStats = db
      .prepare(`
        SELECT
          COUNT(a.id) AS total_marks,
          SUM(CASE WHEN a.status IN ('present', 'late') THEN 1 ELSE 0 END) AS present_marks
        FROM attendance a
        JOIN sessions s ON s.id = a.session_id
        WHERE s.course_id = ?
      `)
      .get(course.id) as { total_marks: number; present_marks: number | null };

    const examStats = db
      .prepare(`
        SELECT AVG((er.score * 100.0) / e.max_score) AS avg_pct
        FROM exam_results er
        JOIN exams e ON e.id = er.exam_id
        WHERE e.course_id = ?
      `)
      .get(course.id) as { avg_pct: number | null };

    const revStats = db
      .prepare('SELECT COALESCE(SUM(amount_egp), 0) AS total FROM payments WHERE course_id = ?')
      .get(course.id) as { total: number };

    const totalMarks = attStats.total_marks || 0;
    const presentMarks = attStats.present_marks || 0;
    const attendanceRate = totalMarks > 0 ? Math.round((presentMarks / totalMarks) * 100) : 0;
    const avgExamPct = examStats.avg_pct ? Math.round(examStats.avg_pct) : 0;
    const ratingScore = (course.rating / 5) * 100;
    const compositeScore = Math.round(ratingScore * 0.4 + attendanceRate * 0.35 + (avgExamPct || 85) * 0.25);

    return {
      ...course,
      enrolled_count: enrolled.cnt,
      sessions_completed: completedSess.cnt,
      attendance_rate: attendanceRate,
      present_marks: presentMarks,
      total_marks: totalMarks,
      avg_exam_pct: avgExamPct,
      total_collected_egp: revStats.total,
      composite_score: compositeScore,
    };
  });
}

export function getHighlights() {
  const courseStats = getCourseAnalytics();
  const bestCourse =
    [...courseStats].sort((a, b) => b.composite_score - a.composite_score || b.rating - a.rating)[0] ?? null;

  const highestAttendanceCourse =
    [...courseStats].sort((a, b) => b.attendance_rate - a.attendance_rate || b.present_marks - a.present_marks)[0] ?? null;

  const students = db
    .prepare("SELECT id, name, age_group FROM students WHERE status = 'active'")
    .all() as Array<{ id: number; name: string; age_group: string }>;

  const studentRanks: StudentRank[] = students.map((st) => {
    const primary = db
      .prepare(`
        SELECT c.title
        FROM enrollments e
        JOIN courses c ON c.id = e.course_id
        WHERE e.student_id = ?
        ORDER BY e.id ASC
        LIMIT 1
      `)
      .get(st.id) as { title: string } | undefined;

    const ex = db
      .prepare(`
        SELECT
          COUNT(*) AS exams_taken,
          AVG((er.score * 100.0) / e.max_score) AS avg_pct,
          AVG(er.evaluation_rating) AS avg_eval
        FROM exam_results er
        JOIN exams e ON e.id = er.exam_id
        WHERE er.student_id = ?
      `)
      .get(st.id) as { exams_taken: number; avg_pct: number | null; avg_eval: number | null };

    const att = db
      .prepare(`
        SELECT
          COUNT(*) AS total_marks,
          SUM(CASE WHEN status IN ('present', 'late') THEN 1 ELSE 0 END) AS present_marks
        FROM attendance
        WHERE student_id = ?
      `)
      .get(st.id) as { total_marks: number; present_marks: number | null };

    const avgExamPct = ex.avg_pct ? Math.round(ex.avg_pct) : 0;
    const avgEval = ex.avg_eval ? Number(ex.avg_eval.toFixed(1)) : 0;
    const attendanceRate = att.total_marks > 0 ? Math.round(((att.present_marks || 0) / att.total_marks) * 100) : 0;
    const smartScore =
      ex.exams_taken > 0
        ? Math.round(avgExamPct * 0.65 + attendanceRate * 0.2 + (avgEval / 5) * 100 * 0.15)
        : Math.round(attendanceRate * 0.3);

    return {
      id: st.id,
      name: st.name,
      age_group: st.age_group,
      primary_course: primary?.title || 'غير مسجل بكورس',
      avg_exam_pct: avgExamPct,
      attendance_rate: attendanceRate,
      avg_evaluation: avgEval,
      smart_score: smartScore,
      exams_taken: ex.exams_taken,
    };
  });

  const sortedStudents = [...studentRanks].sort(
    (a, b) => b.smart_score - a.smart_score || b.avg_exam_pct - a.avg_exam_pct
  );

  const topExamScorers = db
    .prepare(`
      SELECT
        er.id AS result_id,
        s.id AS student_id,
        s.name AS student_name,
        c.title AS course_title,
        e.title AS exam_title,
        e.exam_date,
        er.score,
        e.max_score,
        ROUND((er.score * 100.0) / e.max_score, 1) AS percentage,
        er.evaluation_rating,
        er.teacher_feedback
      FROM exam_results er
      JOIN students s ON s.id = er.student_id
      JOIN exams e ON e.id = er.exam_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY percentage DESC, er.evaluation_rating DESC
      LIMIT 10
    `)
    .all() as unknown as TopExamScorer[];

  const upcomingSessions = db
    .prepare(`
      SELECT
        ses.id,
        ses.course_id,
        c.title AS course_title,
        ses.session_number,
        ses.title,
        ses.session_date,
        ses.start_time,
        ses.end_time,
        ses.room_or_link,
        ses.status,
        ses.is_live,
        ses.live_status,
        ses.live_url
      FROM sessions ses
      JOIN courses c ON c.id = ses.course_id
      WHERE ses.status = 'scheduled'
      ORDER BY ses.session_date ASC, ses.start_time ASC
      LIMIT 8
    `)
    .all();

  const liveSessions = db
    .prepare(`
      SELECT
        ses.id,
        ses.course_id,
        c.title AS course_title,
        c.instructor,
        c.track_type,
        c.language_track,
        c.is_free,
        ses.session_number,
        ses.title,
        ses.session_date,
        ses.start_time,
        ses.end_time,
        ses.room_or_link,
        ses.status,
        ses.notes,
        ses.is_live,
        ses.live_status,
        ses.live_url,
        (SELECT COUNT(*) FROM attendance a WHERE a.session_id = ses.id AND a.status IN ('present', 'late')) AS attendees_count
      FROM sessions ses
      JOIN courses c ON c.id = ses.course_id
      WHERE ses.is_live = 1
      ORDER BY CASE ses.live_status WHEN 'live_now' THEN 0 WHEN 'upcoming' THEN 1 ELSE 2 END, ses.session_date ASC
    `)
    .all();

  const summary = db
    .prepare(`
      SELECT
        (SELECT COUNT(*) FROM courses WHERE is_active = 1) AS active_courses,
        (SELECT COUNT(*) FROM students WHERE status = 'active') AS active_students,
        (SELECT COUNT(*) FROM sessions) AS total_sessions,
        (SELECT COUNT(*) FROM exams) AS total_exams
    `)
    .get() as { active_courses: number; active_students: number; total_sessions: number; total_exams: number };

  return {
    summary,
    bestCourse,
    highestAttendanceCourse,
    smartestStudent: sortedStudents[0] ?? null,
    studentLeaderboard: sortedStudents.slice(0, 6),
    topExamScorers,
    courses: courseStats,
    upcomingSessions,
    liveSessions,
  };
}

export interface StudentRowForReport {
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
}

export function buildStudentReport(student: StudentRowForReport) {
  const enrollments = db
    .prepare(`
      SELECT e.id, e.course_id, e.agreed_price, e.enrolled_at, e.status,
             c.title AS course_title, c.instructor, c.schedule_text, c.sessions_total
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      WHERE e.student_id = ?
    `)
    .all(student.id) as unknown as Array<{
      id: number;
      course_id: number;
      agreed_price: number;
      enrolled_at: string;
      status: string;
      course_title: string;
      instructor: string;
      schedule_text: string;
      sessions_total: number;
    }>;

  const payments = db
    .prepare(`
      SELECT p.id, p.course_id, c.title AS course_title, p.amount_egp, p.payment_method, p.receipt_no, p.payment_date, p.notes
      FROM payments p
      JOIN courses c ON c.id = p.course_id
      WHERE p.student_id = ?
      ORDER BY p.payment_date DESC, p.id DESC
    `)
    .all(student.id) as unknown as Array<{
      id: number;
      course_id: number;
      course_title: string;
      amount_egp: number;
      payment_method: string;
      receipt_no: string;
      payment_date: string;
      notes: string;
    }>;

  const attendanceRecords = db
    .prepare(`
      SELECT a.id, a.status, a.check_in_time, a.check_out_time, a.note,
             s.session_number, s.title AS session_title, s.session_date, s.start_time, s.end_time,
             c.title AS course_title
      FROM attendance a
      JOIN sessions s ON s.id = a.session_id
      JOIN courses c ON c.id = s.course_id
      WHERE a.student_id = ?
      ORDER BY s.session_date DESC, s.id DESC
    `)
    .all(student.id) as unknown as Array<{
      id: number;
      status: 'present' | 'late' | 'absent';
      check_in_time: string;
      check_out_time: string;
      note: string;
      session_number: number;
      session_title: string;
      session_date: string;
      start_time: string;
      end_time: string;
      course_title: string;
    }>;

  const examResults = db
    .prepare(`
      SELECT er.id, er.score, er.evaluation_rating, er.teacher_feedback, er.evaluated_at,
             e.title AS exam_title, e.exam_date, e.max_score, e.passing_score,
             c.title AS course_title
      FROM exam_results er
      JOIN exams e ON e.id = er.exam_id
      JOIN courses c ON c.id = e.course_id
      WHERE er.student_id = ?
      ORDER BY e.exam_date DESC
    `)
    .all(student.id) as unknown as Array<{
      id: number;
      score: number;
      evaluation_rating: number;
      teacher_feedback: string;
      evaluated_at: string;
      exam_title: string;
      exam_date: string;
      max_score: number;
      passing_score: number;
      course_title: string;
    }>;

  const upcomingSessions = db
    .prepare(`
      SELECT s.id, s.session_number, s.title, s.session_date, s.start_time, s.end_time, s.room_or_link,
             s.is_live, s.live_status, s.live_url, c.title AS course_title
      FROM sessions s
      JOIN enrollments e ON e.course_id = s.course_id
      JOIN courses c ON c.id = s.course_id
      WHERE e.student_id = ? AND s.status = 'scheduled'
      ORDER BY s.session_date ASC
    `)
    .all(student.id);

  const totalAgreed = enrollments.reduce((sum, item) => sum + item.agreed_price, 0);
  const totalPaid = payments.reduce((sum, item) => sum + item.amount_egp, 0);
  const totalMarks = attendanceRecords.length;
  const presentCount = attendanceRecords.filter((a) => a.status === 'present').length;
  const lateCount = attendanceRecords.filter((a) => a.status === 'late').length;
  const absentCount = attendanceRecords.filter((a) => a.status === 'absent').length;
  const attendanceRate = totalMarks > 0 ? Math.round(((presentCount + lateCount) / totalMarks) * 100) : 100;

  return {
    student,
    enrollments,
    payments,
    financials: {
      total_agreed: totalAgreed,
      total_paid: totalPaid,
      remaining: Math.max(0, totalAgreed - totalPaid),
    },
    attendance: {
      records: attendanceRecords,
      presentCount,
      lateCount,
      absentCount,
      attendanceRate,
    },
    examResults,
    upcomingSessions,
  };
}

