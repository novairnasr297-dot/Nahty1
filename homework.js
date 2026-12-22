const teacher = location.pathname.startsWith("/teacher");
const token = localStorage.getItem(teacher ? "qm_teacher_token" : "qm_student_token");
const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text || ""; if (cls) e.className = cls; return e; };
const say = (t) => { $("msg").textContent = t; window.scrollTo(0, 0); };
async function api(path, method = "GET", body) {
  const r = await fetch("/api/" + path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: body && JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "حصل خطأ، سجّل الدخول وجرّب تاني");
  return data;
}
// تصغير الصورة قبل الرفع
async function shrink(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.7);
}
function button(text, action) {
  const b = el("button", text);
  b.onclick = async () => { b.disabled = true; try { await action(); } catch (e) { say(e.message); } b.disabled = false; };
  return b;
}
function studentView(h, card) {
  const a = h.answers[0];
  if (a?.score) return card.append(el("p", `درجتك: ${a.score}\n${a.note}`));
  if (a) card.append(el("strong", "اتسلّم، وينفع تعدّله لحد ما يتصحح"));
  const text = el("textarea"); text.placeholder = "اكتب الحل"; text.value = a?.answer || "";
  const file = el("input"); file.type = "file"; file.accept = "image/*"; file.multiple = true;
  card.append(text, el("small", "صور الحل (لحد 3). لو عدّلت التسليم ارفع الصور تاني."), file, button("سلّم الواجب", async () => {
    say("بيترفع...");
    const images = await Promise.all([...file.files].slice(0, 3).map(shrink));
    await api("homework/" + h.id + "/answer", "POST", { answer: text.value, images });
    await load(); say("الواجب اتسلّم");
  }));
}
function teacherView(h, card) {
  card.append(el("small", `${h.grade} | ${h.answers.length} تسليم`));
  for (const a of h.answers) {
    const box = el("div", "", "card"), url = `homework/${h.id}/${a.student_id}`, pics = el("div");
    const score = el("input"); score.placeholder = "الدرجة"; score.value = a.score;
    const note = el("input"); note.placeholder = "ملاحظة"; note.value = a.note;
    box.append(el("strong", a.name), el("p", a.answer), button("عرض الصور", async () => {
      const { images } = await api(url);
      pics.replaceChildren(...(images.length ? images.map((src) => { const i = el("img"); i.src = src; return i; }) : [el("small", "مفيش صور")]));
    }), pics, score, note, button("احفظي التصحيح", async () => { await api(url, "PATCH", { score: score.value, note: note.value }); say("اتحفظ"); }));
    card.append(box);
  }
  card.append(button("مسح الواجب", async () => { if (confirm("تمسحي الواجب وكل تسليماته؟")) { await api("homework/" + h.id, "DELETE"); await load(); } }));
}
async function load() {
  const { homework } = await api("homework");
  $("list").replaceChildren(...homework.map((h) => {
    const card = el("div", "", "card");
    card.append(el("h3", h.title), el("p", h.details), el("small", h.due ? "آخر ميعاد: " + h.due : ""));
    (teacher ? teacherView : studentView)(h, card);
    return card;
  }));
  if (!homework.length) $("list").append(el("p", "مفيش واجب لسه"));
}
(async () => {
  if (teacher) {
    $("new").hidden = false;
    const { grades } = await api("settings/public");
    $("grade").replaceChildren(...[...grades, "الكل"].map((g) => new Option(g, g)));
    $("add").onclick = async () => {
      try {
        await api("homework", "POST", { title: $("title").value, details: $("details").value, grade: $("grade").value, due: $("due").value });
        $("title").value = $("details").value = ""; await load(); say("الواجب نزل");
      } catch (e) { say(e.message); }
    };
  }
  await load();
})().catch((e) => say(e.message));
