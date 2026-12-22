/**
 * Shared API & Utility Module — Queen of Math (Mrs Eman Adel)
 * Works seamlessly against the connected Java backend server OR Supabase Cloud.
 */
(function () {
  const cfg = window.QM_CONFIG || { MODE: "server" };

  function apiBase() {
    if (cfg.SERVER_URL) return cfg.SERVER_URL.replace(/\/$/, "");
    if (location.protocol === "http:" || location.protocol === "https:") {
      return location.origin;
    }
    return "http://localhost:8080";
  }

  function createClient(portalRole) {
    const tokenKey = portalRole === "teacher" ? "qm_teacher_token" : "qm_student_token";
    const userKey = portalRole === "teacher" ? "qm_teacher_user" : "qm_student_user";

    function getToken() {
      return localStorage.getItem(tokenKey) || "";
    }
    function setAuth(token, user) {
      if (token) localStorage.setItem(tokenKey, token);
      if (user) localStorage.setItem(userKey, JSON.stringify(user));
    }
    function getCachedUser() {
      try {
        return JSON.parse(localStorage.getItem(userKey) || "null");
      } catch {
        return null;
      }
    }
    function clearAuth() {
      localStorage.removeItem(tokenKey);
      localStorage.removeItem(userKey);
    }

    async function request(method, path, body) {
      const headers = { "Content-Type": "application/json" };
      const token = getToken();
      if (token) headers["Authorization"] = "Bearer " + token;
      const opts = { method, headers };
      if (body !== undefined && method !== "GET") {
        opts.body = JSON.stringify(body);
      }
      let res;
      try {
        res = await fetch(apiBase() + path, opts);
      } catch {
        throw new Error("تعذر الاتصال بالسيرفر! تأكد من تشغيل ملف start.bat");
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error || "حدث خطأ غير متوقع (" + res.status + ")");
        err.status = res.status;
        throw err;
      }
      return data;
    }

    return {
      portalRole,
      apiBase,
      getToken,
      setAuth,
      getCachedUser,
      clearAuth,
      get: (p) => request("GET", p),
      post: (p, b) => request("POST", p, b),
      put: (p, b) => request("PUT", p, b),
      patch: (p, b) => request("PATCH", p, b),
      del: (p) => request("DELETE", p),
      assetUrl: (u) => (!u ? "" : u.startsWith("http") || u.startsWith("data:") ? u : apiBase() + u)
    };
  }

  // UI Utilities
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDuration(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function initials(name) {
    const parts = String(name || "؟").trim().split(/\s+/);
    return parts.slice(0, 2).map((p) => p[0] || "").join("");
  }

  function toast(message, type = "ok") {
    let box = document.getElementById("qm-toast-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "qm-toast-box";
      box.className = "toast-container";
      document.body.appendChild(box);
    }
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.innerHTML = `<span>${type === "bad" ? "⚠️" : type === "warn" ? "⏳" : "✅"}</span><span>${esc(message)}</span>`;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s";
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function renderMath(root) {
    if (!root) return;
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(root, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "\\[", right: "\\]", display: true },
            { left: "\\(", right: "\\)", display: false },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
        root.querySelectorAll(".katex, .katex-display").forEach((el) => {
          el.setAttribute("dir", "ltr");
        });
      } catch {}
    }
  }

  function initTheme() {
    const saved = localStorage.getItem("qm_theme") || "light";
    document.documentElement.setAttribute("data-theme", saved);
    return saved;
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("qm_theme", next);
    return next;
  }

  function exportCsv(filename, headers, rows) {
    const escCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.map(escCell).join(",")];
    rows.forEach((r) => lines.push(r.map(escCell).join(",")));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function gradeBadge(pct) {
    pct = Number(pct || 0);
    const t = window.QMI18N ? window.QMI18N.t : (k) => k;
    if (pct >= 90) return { label: t("grade_excellent"), cls: "badge-ok" };
    if (pct >= 80) return { label: t("grade_vgood"), cls: "badge-teal" };
    if (pct >= 65) return { label: t("grade_good"), cls: "badge-info" };
    if (pct >= 50) return { label: t("grade_pass"), cls: "badge-warn" };
    return { label: t("grade_review"), cls: "badge-bad" };
  }

  function formatDate(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      const loc = window.QMI18N && window.QMI18N.isEn() ? "en-US" : "ar-EG";
      return d.toLocaleDateString(loc, { year: "numeric", month: "short", day: "numeric" });
    } catch {
      return iso;
    }
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      const loc = window.QMI18N && window.QMI18N.isEn() ? "en-US" : "ar-EG";
      return d.toLocaleString(loc, {
        year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit"
      });
    } catch {
      return iso;
    }
  }

  window.QM = {
    createClient,
    esc,
    formatDate,
    formatDateTime,
    formatDuration,
    initials,
    toast,
    renderMath,
    initTheme,
    toggleTheme,
    exportCsv,
    gradeBadge
  };
})();
