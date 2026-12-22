import { randomUUID } from "node:crypto";
import { toExam, toSub } from "./_exams.js";
const r1 = (v) => Math.round(v * 10) / 10;
const sum = (a, f) => a.reduce((t, x) => t + Number(f(x) || 0), 0);
const avg = (a) => (a.length ? r1(sum(a, (x) => x.percentage) / a.length) : 0);
const s = (v) => String(v ?? "").trim().slice(0, 5000);
const ALL = "الكل";

export async function grades({ me, m, b, path, query, sb, eq, out, Fail }) {
  const [root, section, id, action] = path.split("/");
  const teacher = me.role === "teacher";
  if (root === "teacher" && !teacher) throw new Fail(403, "للمدرّسة فقط");
  const now = new Date().toISOString();

  if (section === "announcements" && m === "POST") {
    if (!s(b.title) || !s(b.body)) throw new Fail(400, "أدخل العنوان ونص الإعلان");
    const [a] = await sb("/rest/v1/announcements", "POST", { id: "ann_" + randomUUID().slice(0, 12), title: s(b.title), body: s(b.body), grade: s(b.grade) || ALL, pinned: !!b.pinned });
    return { announcement: a };
  }
  if (section === "announcements" && m === "DELETE") { await sb("/rest/v1/announcements?" + eq("id", id), "DELETE"); return { ok: true }; }
  if (path === "announcements") {
    const rows = await sb("/rest/v1/announcements?order=pinned.desc,created_at.desc");
    return { announcements: rows.filter((a) => teacher || a.grade === ALL || a.grade === me.grade).map((a) => ({ ...a, createdAt: a.created_at })) };
  }

  const wanted = ["leaderboard", "teacher/dashboard", "student/dashboard"].includes(path) || (root === "teacher" && ["submissions", "grades", "students"].includes(section));
  if (!wanted || (section === "students" && (m !== "GET" || id)) || (path === "student/dashboard" && teacher)) return null;

  const [examRows, subRows, profileRows] = await Promise.all([
    sb("/rest/v1/exams?order=created_at.desc"), sb("/rest/v1/submissions?order=submitted_at.desc"), sb("/rest/v1/profiles?role=eq.student&order=created_at.desc")]);
  const exams = examRows.map(toExam), students = profileRows.map(out);
  const exam = (eid) => exams.find((e) => e.id === eid);
  const student = (sid) => students.find((u) => u.id === sid);
  const full = (x) => {
    const u = student(x.student_id) || {};
    return { ...toSub(x, exam(x.exam_id)), studentName: u.name, studentCode: u.studentCode, studentGrade: u.grade, studentGroup: u.group, parentPhone: u.parentPhone };
  };
  const done = subRows.filter((x) => x.status !== "in_progress").map(full);
  const graded = done.filter((x) => x.status === "graded");
  const board = (g) => students.filter((u) => g === ALL || u.grade === g).map((u) => {
    const mine = graded.filter((x) => x.studentId === u.id);
    return { studentId: u.id, name: u.name, studentCode: u.studentCode, grade: u.grade, examsCount: mine.length, avgPercentage: avg(mine),
      totalEarned: r1(sum(mine, (x) => x.totalScore)), points: Math.round(sum(mine, (x) => x.totalScore) * 10 + mine.filter((x) => x.passed).length * 25) };
  }).sort((a, c) => c.avgPercentage - a.avgPercentage || c.examsCount - a.examsCount || c.points - a.points).map((r, i) => ({ ...r, rank: i + 1 }));
  const rate = (a) => (a.length ? r1((a.filter((x) => x.passed).length * 100) / a.length) : 0);

  if (path === "leaderboard") return { leaderboard: board(query.grade || (teacher ? ALL : me.grade)) };

  if (path === "student/dashboard") {
    const mine = graded.filter((x) => x.studentId === me.id).reverse();
    const lb = board(me.grade), row = lb.find((r) => r.studentId === me.id);
    const open = exams.filter((e) => e.status !== "draft" && (e.grade === ALL || e.grade === me.grade));
    return { student: out(me), topStudents: lb.slice(0, 5),
      stats: { completedExams: mine.length, pendingExams: done.filter((x) => x.studentId === me.id && x.status === "pending_review").length,
        availableExams: open.filter((e) => e.status === "published").length, avgPercentage: avg(mine), bestPercentage: Math.max(0, ...mine.map((x) => x.percentage)),
        passedExams: mine.filter((x) => x.passed).length, passRate: rate(mine), totalEarned: r1(sum(mine, (x) => x.totalScore)),
        totalPossible: r1(sum(mine, (x) => x.maxScore)), rank: row?.rank || 0, totalInGrade: lb.length, points: row?.points || 0 },
      progressTrend: mine.map((x) => ({ examTitle: x.examTitle, percentage: x.percentage, score: x.totalScore, maxScore: x.maxScore, date: x.submittedAt })),
      recentExams: open.map(({ questions, ...e }) => {
        const x = subRows.find((y) => y.exam_id === e.id && y.student_id === me.id);
        return { ...e, questionCount: questions.length, mySubmission: x ? toSub(x, e) : null };
      }) };
  }

  if (path === "teacher/dashboard") {
    const count = (f) => exams.filter(f).length;
    return {
      stats: { totalStudents: students.length, activeStudents: students.filter((u) => u.active).length, totalExams: exams.length,
        publishedExams: count((e) => e.status === "published"), draftExams: count((e) => e.status === "draft"), offlineExams: count((e) => e.type === "offline"),
        totalSubmissions: done.length, pendingReview: done.length - graded.length, avgPercentage: avg(graded), passRate: rate(graded) },
      gradeDistribution: students.reduce((o, u) => ({ ...o, [u.grade]: (o[u.grade] || 0) + 1 }), {}),
      examPerformance: exams.map((e) => { const g = graded.filter((x) => x.examId === e.id); return { title: e.title, grade: e.grade, avg: avg(g), count: g.length }; }),
      recentSubmissions: done.slice(0, 8), topStudents: board(ALL).slice(0, 5) };
  }

  if (section === "students") return { students: students.map((u) => {
    const g = graded.filter((x) => x.studentId === u.id);
    return { ...u, completedExams: g.length, passedExams: g.filter((x) => x.passed).length, avgPercentage: avg(g), bestPercentage: Math.max(0, ...g.map((x) => x.percentage)) };
  }) };

  const table = "/rest/v1/submissions";
  const scoreFields = (total, e) => ({ total_score: r1(total), max_score: e.totalMarks, percentage: r1(Math.min(100, (total / e.totalMarks) * 100)),
    passed: total >= e.passingMarks, status: "graded", graded_at: now });

  if (section === "grades" && id === "record" && m === "POST") {
    const e = exam(b.examId), u = student(b.studentId);
    if (!e || !u) throw new Fail(404, "الامتحان أو الطالب غير موجود");
    const change = { ...scoreFields(Math.max(0, Math.min(e.totalMarks, Number(b.score) || 0)), e), teacher_feedback: s(b.feedback), is_offline: true };
    const old = subRows.find((x) => x.exam_id === e.id && x.student_id === u.id);
    const [x] = old ? await sb(table + "?" + eq("id", old.id), "PATCH", change)
      : await sb(table, "POST", { ...change, id: "sub_" + randomUUID().slice(0, 12), exam_id: e.id, student_id: u.id, submitted_at: now });
    return { submission: full(x) };
  }
  if (section !== "submissions") return null;
  if (m === "GET" && !id) {
    const list = done.filter((x) => (!query.examId || x.examId === query.examId) && (!query.status || query.status === "all" || x.status === query.status)
      && (!query.grade || query.grade === ALL || x.studentGrade === query.grade));
    return { submissions: list.sort((a, c) => (c.status === "pending_review") - (a.status === "pending_review")) };
  }
  const x = subRows.find((y) => y.id === id);
  if (!x) throw new Fail(404, "التسليم غير موجود");
  const e = exam(x.exam_id);
  if (m === "DELETE") { await sb(table + "?" + eq("id", id), "DELETE"); return { ok: true }; }
  if (m === "GET") return { submission: full(x), exam: { ...e, questions: undefined }, showAnswers: true, student: student(x.student_id) || null,
    reviewQuestions: e.questions.map((q) => ({ ...q, studentAnswer: x.answers?.[q.id] || {}, score: x.question_scores?.[q.id] || {} })) };
  if (m === "PATCH" && action === "grade") {
    const bonus = Number(b.manualBonus ?? x.manual_bonus) || 0;
    const total = b.questionScores
      ? Math.max(0, Math.min(e.totalMarks + Math.max(0, bonus), sum(e.questions, (q) => b.questionScores[q.id]?.earned) + bonus))
      : Math.max(0, Number(b.totalScore ?? x.total_score) || 0);
    const change = { ...scoreFields(total, e), manual_bonus: r1(bonus), ...(b.questionScores ? { question_scores: b.questionScores } : {}),
      ...("teacherFeedback" in b ? { teacher_feedback: s(b.teacherFeedback) } : {}) };
    const [done1] = await sb(table + "?" + eq("id", id), "PATCH", change);
    return { submission: full(done1) };
  }
  return null;
}
