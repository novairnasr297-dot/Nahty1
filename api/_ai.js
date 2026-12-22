const s = (v) => String(v ?? "").trim();
export const load = async (sb, key) => (await sb(`/rest/v1/app_settings?key=eq.${key}`))[0]?.value || {};
const save = (sb, key, value, Fail) => sb("/rest/v1/app_settings?on_conflict=key", "POST", { key, value }, undefined, "resolution=merge-duplicates");

export async function extras(ctx) {
  const { me, m, b, path, sb, eq, out, Fail } = ctx;
  if (path === "auth/profile" && m === "PATCH") {
    const change = {};
    for (const [k, c] of [["name", "name"], ["phone", "phone"], ["parentPhone", "parent_phone"], ["group", "student_group"]]) if (k in b) change[c] = s(b[k]).slice(0, 200);
    if ("name" in change && change.name.length < 3) throw new Fail(400, "الاسم قصير");
    const [p] = await sb("/rest/v1/profiles?" + eq("id", me.id), "PATCH", change);
    return { user: out(p) };
  }
  if (path === "auth/change-password" && m === "POST") {
    if (String(b.newPassword || "").length < 6) throw new Fail(400, "كلمة المرور يجب أن لا تقل عن 6 أحرف");
    try { await sb("/auth/v1/token?grant_type=password", "POST", { email: me.email, password: String(b.currentPassword || "") }); }
    catch { throw new Fail(400, "كلمة المرور الحالية غير صحيحة"); }
    await sb("/auth/v1/admin/users/" + me.id, "PUT", { password: String(b.newPassword) });
    return { ok: true };
  }
  if (!path.startsWith("teacher/")) return null;
  if (me.role !== "teacher") throw new Fail(403, "للمدرّسة فقط");
  const [, section, a, id] = path.split("/");
  if (section === "upload") {
    const url = String(b.dataUrl || "");
    if (!/^data:image\/(png|jpe?g|webp|gif);base64,/.test(url) || url.length > 800000) throw new Fail(400, "اختاري صورة أصغر من 500 كيلوبايت");
    return { url };
  }
  if (section === "settings" && m === "PUT") {
    const value = await load(sb, "platform");
    for (const k of ["platformName", "teacherName", "whatsapp", "grades", "groups"]) if (k in b) value[k] = b[k];
    await save(sb, "platform", value);
    return { settings: value };
  }
  return null;
}
