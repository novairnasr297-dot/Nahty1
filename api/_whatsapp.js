// يرسل نتيجة الطالب لولي الأمر عبر WhatsApp Cloud API (قالب معتمد من Meta)
export async function notifyParent(sb, row) {
  const { WHATSAPP_TOKEN: token, WHATSAPP_PHONE_ID: phoneId } = process.env;
  if (!token || !phoneId) return;
  const [[student], [exam]] = await Promise.all([
    sb("/rest/v1/profiles?id=eq." + encodeURIComponent(row.student_id)),
    sb("/rest/v1/exams?id=eq." + encodeURIComponent(row.exam_id))]);
  let to = String(student?.parent_phone || "").replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632).replace(/\D/g, "").replace(/^00/, "");
  if (/^01\d{9}$/.test(to)) to = "2" + to;
  if (!to) return;
  const r = await fetch(`https://graph.facebook.com/v23.0/${phoneId}/messages`, {
    method: "POST", signal: AbortSignal.timeout(8000),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "template", template: {
      name: process.env.WHATSAPP_TEMPLATE || "exam_result", language: { code: "ar" },
      components: [{ type: "body", parameters: [student.name, exam.title, row.total_score, row.max_score].map((v) => ({ type: "text", text: String(v) })) }] } })
  });
  if (!r.ok) console.error("WhatsApp:", r.status, await r.text());
}
