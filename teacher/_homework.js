const s = (v) => String(v ?? "").trim().slice(0, 5000);
const H = "/rest/v1/homework?", A = "/rest/v1/homework_answers?";
const LIGHT = "select=homework_id,student_id,answer,score,note,submitted_at&";

export async function homework({ me, m, b, path, sb, eq, Fail }) {
  const [root, id, studentId] = path.split("/");
  if (root !== "homework") return null;
  const teacher = me.role === "teacher";
  if (m === "GET" && !id) {
    const [list, answers, students] = await Promise.all([
      sb(H + "order=created_at.desc"),
      sb(A + LIGHT + (teacher ? "order=submitted_at.desc" : eq("student_id", me.id))),
      teacher ? sb("/rest/v1/profiles?select=id,name") : []]);
    const named = answers.map((a) => ({ ...a, name: students.find((u) => u.id === a.student_id)?.name }));
    return { homework: list.filter((h) => teacher || h.grade === "الكل" || h.grade === me.grade)
      .map((h) => ({ ...h, answers: named.filter((a) => a.homework_id === h.id) })) };
  }
  if (teacher) {
    if (m === "POST" && !id) {
      if (!s(b.title) || !s(b.grade)) throw new Fail(400, "اكتبي عنوان الواجب واختاري الصف");
      await sb("/rest/v1/homework", "POST", { title: s(b.title), details: s(b.details), grade: s(b.grade), due: s(b.due) });
      return { ok: true };
    }
    if (m === "DELETE" && id && !studentId) { await sb(H + eq("id", id), "DELETE"); return { ok: true }; }
    const one = A + eq("homework_id", id) + "&" + eq("student_id", studentId);
    if (m === "GET") return { images: (await sb(one))[0]?.images || [] };
    if (m === "PATCH") { await sb(one, "PATCH", { score: s(b.score), note: s(b.note) }); return { ok: true }; }
  } else if (m === "POST" && id) {
    const [h] = await sb(H + eq("id", id));
    if (!h || (h.grade !== "الكل" && h.grade !== me.grade)) throw new Fail(404, "الواجب غير متاح");
    const images = (Array.isArray(b.images) ? b.images : []).slice(0, 3).filter((u) => /^data:image\/jpeg;base64,/.test(u) && u.length < 900000);
    if (!s(b.answer) && !images.length) throw new Fail(400, "اكتب الحل أو ارفع صورة");
    const mine = A + eq("homework_id", id) + "&" + eq("student_id", me.id);
    const [old] = await sb(mine);
    if (old?.score) throw new Fail(409, "الواجب اتصحح خلاص");
    const row = { answer: s(b.answer), images, submitted_at: new Date().toISOString() };
    if (old) await sb(mine, "PATCH", row);
    else await sb("/rest/v1/homework_answers", "POST", { ...row, homework_id: id, student_id: me.id });
    return { ok: true };
  }
  throw new Fail(403, "غير مسموح");
}
