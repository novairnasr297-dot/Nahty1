import { randomInt } from "node:crypto";
import { exams } from "./_exams.js";
import { grades } from "./_grades.js";
import { notifyParent } from "./_whatsapp.js";
import { extras, load, gradeSubmission, setOidc } from "./_ai.js";
export const config = { maxDuration: 60 };
const URL_ = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY;

class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }

async function sb(path, method = "GET", body, token, prefer) {
  const r = await fetch(URL_ + path, {
    method,
    headers: { apikey: KEY, "Content-Type": "application/json", Prefer: ["return=representation", prefer].filter(Boolean).join(","),
      // مفاتيح sb_secret_ ليست JWT، فلا تُرسل في Authorization
      ...(token || KEY.startsWith("eyJ") ? { Authorization: "Bearer " + (token || KEY) } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Fail(r.status, data?.msg || data?.message || "خطأ في قاعدة البيانات");
  // أي درجة تتحفظ نهائياً تتبعت لولي الأمر؛ فشل الإرسال لا يوقف الحفظ
  if (path.startsWith("/rest/v1/submissions") && body?.status === "graded" && data?.[0])
    await notifyParent(sb, data[0]).catch((e) => console.error("WhatsApp:", e.message));
  return data;
}
const profiles = (q) => sb("/rest/v1/profiles?" + q);
const eq = (col, v) => `${col}=eq.${encodeURIComponent(v)}`;
const out = (p) => ({ id: p.id, name: p.name, email: p.email, phone: p.phone, parentPhone: p.parent_phone, role: p.role,
  grade: p.grade, group: p.student_group, studentCode: p.student_code, active: p.active, createdAt: p.created_at });
const s = (v, d = "") => String(v ?? d).trim().slice(0, 200);
const checkPw = (p) => { if (String(p || "").length < 6) throw new Fail(400, "كلمة المرور يجب أن لا تقل عن 6 أحرف"); return String(p); };
const columns = { name: "name", phone: "phone", parentPhone: "parent_phone", grade: "grade", group: "student_group" };
const pick = (b) => Object.fromEntries(Object.entries(columns).filter(([k]) => k in b).map(([k, c]) => [c, s(b[k])]));

async function createStudent(b) {
  const name = s(b.name), email = s(b.email).toLowerCase() || `stu${Date.now()}@student.com`;
  if (name.length < 3) throw new Fail(400, "الرجاء إدخال اسم الطالب");
  const password = checkPw(b.password || "123456");
  const u = await sb("/auth/v1/admin/users", "POST", { email, password, email_confirm: true });
  try {
    const [p] = await sb("/rest/v1/profiles", "POST", { ...pick(b), name, id: u.id, email, role: "student", student_code: "QM-" + randomInt(100000, 999999) });
    return p;
  } catch (e) {
    await sb("/auth/v1/admin/users/" + u.id, "DELETE");
    throw e;
  }
}

async function login(identifier, password, role) {
  let found;
  for (const [col, v] of [["email", identifier.toLowerCase()], ["student_code", identifier.toUpperCase()], ["phone", identifier]]) {
    const rows = await profiles(eq(col, v) + "&limit=2");
    if (rows.length === 1) { found = rows[0]; break; }
  }
  if (!found) throw new Fail(401, "بيانات الدخول غير صحيحة");
  let t;
  try { t = await sb("/auth/v1/token?grant_type=password", "POST", { email: found.email, password }); }
  catch { throw new Fail(401, "بيانات الدخول غير صحيحة"); }
  if (!found.active) throw new Fail(403, "هذا الحساب موقوف حالياً");
  if (role && role !== found.role) throw new Fail(403, "ادخل من البوابة المخصصة لحسابك");
  return { token: t.access_token, user: out(found) };
}

async function auth(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!token) throw new Fail(401, "سجّل الدخول أولاً");
  let u;
  try { u = await sb("/auth/v1/user", "GET", null, token); } catch { throw new Fail(401, "انتهت الجلسة، سجّل الدخول من جديد"); }
  const [p] = await profiles(eq("id", u.id));
  if (!p || !p.active) throw new Fail(403, "الحساب غير متاح");
  return p;
}

const base = {
    platformName: "Queen of Math", teacherName: "Mrs Eman Adel",
    grades: ["الصف الأول الابتدائي", "الصف الثاني الابتدائي", "الصف الثالث الابتدائي", "الصف الرابع الابتدائي", "الصف الخامس الابتدائي", "الصف السادس الابتدائي", "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي", "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"],
    groups: ["مجموعة السبت والثلاثاء 4 م", "مجموعة الأحد والأربعاء 6 م", "مجموعة الاثنين والخميس 5 م", "أونلاين فقط"]
};

async function route(req) {
  const path = String(req.query.p || ""), m = req.method, b = req.body || {};
  if (path === "health") return { ok: true };
  if (path === "settings/public") return {
    ...base,
    ...(await load(sb, "platform").catch(() => ({})))
  };
  if (path === "auth/register" && m === "POST") {
    checkPw(b.password);
    if (!s(b.email).includes("@")) throw new Fail(400, "الرجاء إدخال بريد إلكتروني صحيح");
    await createStudent(b);
    return login(s(b.email), String(b.password), "student");
  }
  if (path === "auth/login" && m === "POST") return login(s(b.identifier || b.email), String(b.password || ""), s(b.role));
  if (path === "auth/logout") return { ok: true };
  const me = await auth(req);
  if (path === "auth/me") return { user: out(me) };
  const [root, section, id] = path.split("/");
  const more = await extras({ me, m, b, path, sb, eq, out, Fail });
  if (more) return more;
  const result = await exams({ me, m, b, path, sb, eq, Fail });
  if (result) {
    // تصحيح مبدئي للمقالي لو مفعّل؛ فشله لا يضيّع التسليم
    if (path.endsWith("/submit") && result.submission?.status === "pending_review" && (await load(sb, "ai")).autoGradeOnSubmit) {
      const [sub] = await sb("/rest/v1/submissions?" + eq("id", result.submission.id));
      await gradeSubmission({ sb, eq, Fail }, sub, "ar", false).catch(() => {});
    }
    return result;
  }
  const extra = await grades({ me, m, b, path, query: req.query, sb, eq, out, Fail });
  if (extra) return extra;
  if (root === "teacher") {
    if (me.role !== "teacher") throw new Fail(403, "للمدرّسة فقط");
    if (section === "students") {
      if (m === "GET" && !id) {
        const rows = await profiles("role=eq.student&order=created_at.desc");
        return { students: rows.map((p) => ({ ...out(p), completedExams: 0, passedExams: 0, avgPercentage: 0, bestPercentage: 0 })) };
      }
      if (m === "POST" && !id) return { student: out(await createStudent(b)) };
      const [st] = await profiles(eq("id", id) + "&role=eq.student");
      if (!st) throw new Fail(404, "الطالب غير موجود");
      if (m === "DELETE") { await sb("/auth/v1/admin/users/" + st.id, "DELETE"); return { ok: true }; }
      if (m === "PATCH") {
        if (b.newPassword) await sb("/auth/v1/admin/users/" + st.id, "PUT", { password: checkPw(b.newPassword) });
        const change = { ...pick(b), ...("active" in b ? { active: !!b.active } : {}) };
        if (!Object.keys(change).length) return { student: out(st) };
        const [p] = await sb("/rest/v1/profiles?" + eq("id", st.id), "PATCH", change);
        return { student: out(p) };
      }
    }
  }
  throw new Fail(501, "الجزء ده لسه هيتنقل في المرحلة الجاية");
}

export default async function handler(req, res) {
  setOidc(req.headers["x-vercel-oidc-token"]);
  try {
    if (!URL_ || !KEY) throw new Fail(500, "أضف SUPABASE_URL و SUPABASE_SERVICE_KEY في إعدادات Vercel");
    res.status(200).json(await route(req));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.status ? e.message : "حدث خطأ في السيرفر" });
  }
}
