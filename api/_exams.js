import { randomUUID } from "node:crypto";
const s = (v, d = "") => String(v ?? d).trim().slice(0, 5000);
const num = (v, d) => (Number.isFinite(Number(v)) && v !== "" && v !== null ? Number(v) : d);
const r1 = (v) => Math.round(v * 10) / 10;
const newId = (p) => p + randomUUID().slice(0, 12);
const map = { title: "title", description: "description", grade: "grade", unit: "unit", type: "type", durationMinutes: "duration_minutes",
  totalMarks: "total_marks", passingMarks: "passing_marks", status: "status", shuffleQuestions: "shuffle_questions",
  allowReview: "allow_review", availableUntil: "available_until", questions: "questions", createdAt: "created_at", updatedAt: "updated_at" };
export const toExam = (r) => ({ id: r.id, ...Object.fromEntries(Object.entries(map).map(([k, c]) => [k, k.endsWith("Marks") ? Number(r[c]) : r[c]])) });
const toRow = (e) => Object.fromEntries(Object.entries(map).filter(([k]) => k in e).map(([k, c]) => [c, e[k]]));

function normalize(old, b, Fail) {
  const e = { grade: "الصف الأول الثانوي", type: "online", status: "draft", durationMinutes: 30, totalMarks: 20,
    shuffleQuestions: false, allowReview: true, questions: [], ...(old || {}) };
  for (const k of Object.keys(map)) if (k in b && !k.endsWith("At")) e[k] = b[k];
  e.title = s(e.title);
  if (!e.title) throw new Fail(400, "الرجاء إدخال عنوان الامتحان");
  for (const k of ["description", "unit", "availableUntil"]) e[k] = s(e[k]);
  e.durationMinutes = Math.max(1, Math.round(num(e.durationMinutes, 30)));
  e.questions = (Array.isArray(e.questions) ? e.questions : []).filter((q) => s(q.text)).map((q) => ({
    id: s(q.id) || newId("q_"), type: s(q.type, "mcq"), text: s(q.text), image: String(q.image || ""),
    options: q.options?.length ? q.options : q.type === "tf" ? ["صح", "خطأ"] : [],
    correctIndex: num(q.correctIndex, 0), modelAnswer: s(q.modelAnswer), marks: r1(Math.max(0.5, num(q.marks, 1))) }));
  e.totalMarks = r1(e.type === "offline" || !e.questions.length ? Math.max(1, num(e.totalMarks, 20)) : e.questions.reduce((a, q) => a + q.marks, 0));
  e.passingMarks = r1(Math.min(e.totalMarks, Math.max(0, num(e.passingMarks, e.totalMarks / 2))));
  e.updatedAt = new Date().toISOString();
  return e;
}

export const toSub = (x, exam) => ({ id: x.id, examId: x.exam_id, studentId: x.student_id, examTitle: exam?.title || "امتحان محذوف",
  examUnit: exam?.unit || "", examType: exam?.type || "online", status: x.status, autoScore: Number(x.auto_score),
  manualBonus: Number(x.manual_bonus), totalScore: Number(x.total_score), maxScore: Number(x.max_score), percentage: Number(x.percentage),
  passed: x.passed, teacherFeedback: x.teacher_feedback, isOffline: x.is_offline, timeSpentSeconds: x.time_spent_seconds,
  startedAt: x.started_at, submittedAt: x.submitted_at, gradedAt: x.graded_at });

function review(exam, x) {
  const show = exam.allowReview && x.status === "graded";
  return { submission: toSub(x, exam), exam, showAnswers: show,
    reviewQuestions: !exam.allowReview ? [] : exam.questions.map(({ correctIndex, modelAnswer, ...q }) => ({
      ...q, ...(show ? { correctIndex, modelAnswer } : {}), studentAnswer: x.answers?.[q.id] || {}, score: x.question_scores?.[q.id] || {} })) , ...{ exam: { ...exam, questions: undefined } } };
}

// لا ترسل الإجابات الصحيحة أثناء الامتحان
function active(exam, x) {
  const qs = exam.questions.map(({ correctIndex, modelAnswer, ...q }) => q);
  if (exam.shuffleQuestions) {
    const key = (q) => [...(x.id + q.id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
    qs.sort((a, b) => key(a) - key(b));
  }
  return { submission: { id: x.id, startedAt: x.started_at, answers: x.answers || {}, timeSpentSeconds: x.time_spent_seconds },
    exam: { ...exam, questions: qs } };
}

function grade(exam, answers) {
  let score = 0, max = 0, essay = false;
  const scores = {};
  for (const q of exam.questions) {
    max += q.marks;
    if (q.type === "essay") { essay = true; scores[q.id] = { earned: 0, max: q.marks, pending: true, note: "" }; continue; }
    const c = answers[q.id]?.optionIndex;
    const ok = c !== undefined && c !== null && c !== "" && Number(c) === q.correctIndex;
    if (ok) score += q.marks;
    scores[q.id] = { earned: ok ? q.marks : 0, max: q.marks, correct: ok, pending: false, note: "" };
  }
  return { answers, question_scores: scores, auto_score: r1(score), total_score: r1(score), max_score: r1(max),
    percentage: max ? r1((score / max) * 100) : 0, passed: !essay && score >= exam.passingMarks,
    status: essay ? "pending_review" : "graded", graded_at: essay ? null : new Date().toISOString() };
}

export async function exams({ me, m, b, path, sb, eq, Fail }) {
  const [root, section, id, action] = path.split("/");
  const table = "/rest/v1/exams?", subs = "/rest/v1/submissions?";
  const getExam = async (eid) => {
    const [row] = await sb(table + eq("id", eid));
    if (!row) throw new Fail(404, "الامتحان غير موجود");
    return toExam(row);
  };

  if (root === "teacher" && section === "exams") {
    if (me.role !== "teacher") throw new Fail(403, "للمدرّسة فقط");
    if (m === "GET" && !id) {
      const [rows, all] = await Promise.all([sb(table + "order=created_at.desc"), sb(subs + "select=exam_id,status,percentage")]);
      return { exams: rows.map((row) => {
        const done = all.filter((x) => x.exam_id === row.id && x.status !== "in_progress");
        const g = done.filter((x) => x.status === "graded");
        return { ...toExam(row), questionCount: row.questions.length, submissionCount: done.length, pendingCount: done.length - g.length,
          avgPercentage: g.length ? r1(g.reduce((a, x) => a + Number(x.percentage), 0) / g.length) : 0 };
      }) };
    }
    if (m === "POST" && !id) {
      const [row] = await sb("/rest/v1/exams", "POST", { ...toRow(normalize(null, b, Fail)), id: newId("ex_") });
      return { exam: toExam(row) };
    }
    const exam = await getExam(id);
    if (m === "GET") return { exam };
    if (m === "DELETE") { await sb(table + eq("id", id), "DELETE"); return { ok: true }; }
    if (m === "POST" && action === "duplicate") {
      const { id: _, createdAt, ...copy } = exam;
      const [row] = await sb("/rest/v1/exams", "POST", { ...toRow({ ...copy, title: exam.title + " (نسخة)", status: "draft" }), id: newId("ex_") });
      return { exam: toExam(row) };
    }
    if (m === "PUT" || (m === "PATCH" && action === "status")) {
      const change = action === "status" ? { status: s(b.status, "draft") } : toRow(normalize(exam, b, Fail));
      const [row] = await sb(table + eq("id", id), "PATCH", change);
      return { exam: toExam(row) };
    }
  }

  if (root !== "student" || me.role !== "student") return null;
  const mine = eq("student_id", me.id);
  const open = (e) => e.grade === "الكل" || e.grade === me.grade;
  if (section === "exams" && m === "GET") {
    const [rows, all] = await Promise.all([sb(table + "status=neq.draft&order=created_at.desc"), sb(subs + mine)]);
    return { exams: rows.map(toExam).filter(open).map(({ questions, ...e }) => {
      const x = all.find((y) => y.exam_id === e.id);
      return { ...e, questionCount: questions.length, mySubmission: x ? toSub(x, e) : null };
    }) };
  }
  if (section === "exams" && action === "start") {
    const exam = await getExam(id);
    if (exam.type === "offline" || exam.status !== "published" || !open(exam)) throw new Fail(403, "هذا الامتحان غير متاح لك");
    let [x] = await sb(subs + mine + "&" + eq("exam_id", id));
    if (x && x.status !== "in_progress") throw new Fail(409, "لقد أتممت هذا الامتحان بالفعل");
    if (!x) {
      if (exam.availableUntil && Date.parse(exam.availableUntil) < Date.now()) throw new Fail(403, "انتهى موعد الامتحان");
      [x] = await sb("/rest/v1/submissions", "POST", { id: newId("sub_"), exam_id: id, student_id: me.id, max_score: exam.totalMarks });
    }
    return active(exam, x);
  }
  if (section !== "submissions") return null;
  if (m === "GET" && !id) {
    const [rows, all] = await Promise.all([sb(table + "select=id,title,unit,type"), sb(subs + mine + "&status=neq.in_progress&order=submitted_at.desc")]);
    return { submissions: all.map((x) => toSub(x, rows.find((e) => e.id === x.exam_id))) };
  }
  const [x] = await sb(subs + mine + "&" + eq("id", id));
  if (!x) throw new Fail(404, "المحاولة غير موجودة");
  const exam = await getExam(x.exam_id);
  if (m === "GET") return review(exam, x);
  if (x.status !== "in_progress") {
    if (action === "submit") return { ...review(exam, x), alreadySubmitted: true };
    throw new Fail(409, "تم تسليم هذا الامتحان بالفعل");
  }
  const late = Date.now() > Date.parse(x.started_at) + (exam.durationMinutes + 2) * 60000;
  const answers = !late && b.answers ? b.answers : x.answers || {};
  const spent = Math.max(0, Math.round(num(b.timeSpentSeconds, x.time_spent_seconds)));
  const stillOpen = subs + eq("id", id) + "&status=eq.in_progress";
  if (action === "save") {
    await sb(stillOpen, "PATCH", { answers, time_spent_seconds: spent });
    return { ok: true, savedAt: new Date().toISOString() };
  }
  const [done] = await sb(stillOpen, "PATCH", { ...grade(exam, answers), time_spent_seconds: spent, submitted_at: new Date().toISOString() });
  return review(exam, done || x);
}
