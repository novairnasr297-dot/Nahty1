/**
 * Queen of Math — Teacher Portal (Mrs Eman Adel)
 * Complete exam creation, student accounts, auto + manual grading, offline grades & analytics.
 */
(function () {
  const api = QM.createClient("teacher");
  const { esc, toast, renderMath, formatDate, formatDateTime, initials, exportCsv, gradeBadge } = QM;
  const { t, tGrade, tGroup, isEn, toggleLang, getLang } = window.QMI18N;

  const MATH_SNIPPETS = [
    ["x²", "\\(x^2\\)"],
    ["√x", "\\(\\sqrt{x}\\)"],
    ["a/b", "\\(\\frac{a}{b}\\)"],
    ["π", "\\(\\pi\\)"],
    ["lim", "\\(\\lim_{x\\to \\infty}\\)"],
    ["∫", "\\(\\int f(x)\\,dx\\)"],
    ["∑", "\\(\\sum_{i=1}^{n}\\)"],
    ["sin θ", "\\(\\sin\\theta\\)"],
    ["Δ", "\\(\\Delta\\)"],
    ["≤ / ≥", "\\(\\le\\)"],
    ["∞", "\\(\\infty\\)"]
  ];

  const state = {
    user: null,
    settings: { grades: ["الصف الثالث الإعدادي", "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"], groups: [] },
    page: "dashboard", // dashboard | exams | builder | grades | students | announcements | settings
    dashboard: null,
    exams: [],
    students: [],
    submissions: [],
    announcements: [],
    // Filters
    gradeFilter: "الكل",
    examFilter: "",
    subStatusFilter: "all",
    studentSearch: "",
    subSearch: "",
    // Builder draft
    editingExam: null,
    // AI Agent state
    aiConfig: { configured: false, apiKeyMasked: "", model: "gemini-2.5-flash", autoGradeOnSubmit: false, gradingTone: "", defaultLang: "ar" },
    aiFiles: [], // [{ name, mimeType, dataUrl, textContent }]
    aiGenerated: null,
    aiBusy: false,
    sidebarOpen: false
  };

  const app = () => document.getElementById("app");
  const modalRoot = () => document.getElementById("modal-root");

  async function init() {
    QM.initTheme();
    try {
      state.settings = await api.get("/api/settings/public");
    } catch {}
    if (api.getToken()) {
      try {
        const me = await api.get("/api/auth/me");
        if (me.user && me.user.role === "teacher") {
          state.user = me.user;
          await loadAllData();
          render();
          return;
        }
      } catch {
        api.clearAuth();
      }
    }
    renderAuth();
  }

  // تحديث تلقائي للوحة والدرجات كل 10 ثواني، من غير ما يقطع الكتابة
  setInterval(async () => {
    const modal = document.getElementById("modal-root");
    if (!state.user || document.hidden || !["dashboard", "grades"].includes(state.page)) return;
    if ((modal && modal.innerHTML.trim()) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) return;
    try {
      const before = JSON.stringify(state.submissions);
      await loadAllData();
      if (before !== JSON.stringify(state.submissions)) render();
    } catch {}
  }, 10000);

  async function loadAllData() {
    const [dash, exRes, stuRes, subRes, annRes, setRes, aiRes] = await Promise.all([
      api.get("/api/teacher/dashboard"),
      api.get("/api/teacher/exams"),
      api.get("/api/teacher/students"),
      api.get("/api/teacher/submissions"),
      api.get("/api/announcements"),
      api.get("/api/settings/public"),
      api.get("/api/teacher/ai/config").catch(() => ({ configured: false, model: "gemini-2.5-flash" }))
    ]);
    state.dashboard = dash;
    state.exams = exRes.exams || [];
    state.students = stuRes.students || [];
    state.submissions = subRes.submissions || [];
    state.announcements = annRes.announcements || [];
    state.settings = setRes || state.settings;
    state.aiConfig = aiRes || state.aiConfig;
  }

  // ==================== AUTH SCREEN ====================

  function renderAuth() {
    const studentUrl = (window.QM_CONFIG && window.QM_CONFIG.STUDENT_PORTAL_URL) || "http://localhost:8080";
    app().innerHTML = `
      <div class="auth-screen">
        <div class="auth-hero math-pattern">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <span style="font-family:var(--font-en);color:var(--gold-300);font-weight:800;letter-spacing:0.06em">TEACHER PORTAL</span>
            <div style="display:flex;align-items:center;gap:8px">
              <button type="button" class="hero-chip lang-btn" id="t-auth-lang" style="cursor:pointer;background:rgba(216,181,99,0.18);border:1px solid rgba(216,181,99,0.45);color:var(--gold-300);padding:5px 12px;border-radius:99px">🌐 ${t("switch_lang")}</button>
              <a href="${esc(studentUrl)}" target="_blank" class="hero-chip" style="text-decoration:none;background:rgba(216,181,99,0.18);border:1px solid rgba(216,181,99,0.45);color:var(--gold-300);padding:5px 13px;border-radius:99px;font-size:0.82rem;font-weight:700">🎓 ${t("student_portal_link")}</a>
            </div>
          </div>
          <div class="auth-hero-center">
            <img src="logo.png" alt="Queen of Math - Miss Eman Adel" class="auth-logo-big">
            <h1>${t("t_hero_title")}</h1>
            <p>${t("t_hero_desc")}</p>
            <div class="auth-features">
              <div class="auth-feat"><strong>🤖</strong>${t("t_feat_1")}</div>
              <div class="auth-feat"><strong>⚡</strong>${t("t_feat_2")}</div>
              <div class="auth-feat"><strong>📊</strong>${t("t_feat_3")}</div>
            </div>
          </div>
          <div dir="ltr" style="font-size:0.8rem;color:rgba(255,255,255,0.65);text-align:center">
            © 2026 Queen of Math — Miss Eman Adel
          </div>
        </div>

        <div class="auth-panel">
          <div class="auth-card">
            <div style="text-align:center;margin-bottom:22px">
              <h2 style="margin:0 0 6px;font-size:1.35rem;font-weight:900">${t("t_login_title")}</h2>
              <p style="margin:0;color:var(--ink-muted);font-size:0.88rem">${t("t_login_sub")}</p>
            </div>
            <div id="t-auth-err" style="display:none;background:var(--bad-bg);color:var(--bad);padding:10px 14px;border-radius:10px;font-size:0.86rem;font-weight:700;margin-bottom:14px"></div>
            <form id="t-login-form">
              <div class="field">
                <label>${t("email_lbl")}</label>
                <input class="input" type="email" name="identifier" id="t-email" placeholder="eman@queenofmath.com" required>
              </div>
              <div class="field">
                <label>${t("password")}</label>
                <input class="input" type="password" name="password" id="t-pw" placeholder="••••••••" required>
              </div>
              <button class="btn btn-primary btn-lg" style="width:100%;margin-top:6px" type="submit">${t("enter_dashboard")}</button>
            </form>
            <div class="demo-box">
              <strong>${t("default_login")}</strong><br>
              ${t("email_lbl")}: <code>eman@queenofmath.com</code><br>
              ${t("password")}: <code>Queen2026!</code>
              <div style="margin-top:8px">
                <button type="button" class="btn btn-gold btn-sm" id="fill-demo-t">${t("autofill_demo")}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("t-auth-lang").onclick = () => { toggleLang(); renderAuth(); };
    document.getElementById("fill-demo-t").onclick = () => {
      document.getElementById("t-email").value = "eman@queenofmath.com";
      document.getElementById("t-pw").value = "Queen2026!";
    };
    document.getElementById("t-login-form").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const btn = e.target.querySelector("button[type=submit]");
      btn.disabled = true;
      try {
        const res = await api.post("/api/auth/login", {
          identifier: fd.get("identifier"),
          password: fd.get("password"),
          role: "teacher"
        });
        api.setAuth(res.token, res.user);
        state.user = res.user;
        await loadAllData();
        toast("أهلاً بكِ يا ميس إيمان! 👑");
        render();
      } catch (err) {
        const box = document.getElementById("t-auth-err");
        box.textContent = err.message;
        box.style.display = "block";
        btn.disabled = false;
      }
    };
  }

  // ==================== APP SHELL ====================

  function render() {
    const pendingCount = (state.dashboard?.stats?.pendingReview) || 0;
    const studentUrl = (window.QM_CONFIG && window.QM_CONFIG.STUDENT_PORTAL_URL) || "http://localhost:8080";
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";

    const navItems = [
      { id: "dashboard", icon: "📊", label: t("t_nav_dashboard") },
      { id: "exams", icon: "📝", label: t("t_nav_exams"), badge: state.exams.length || "" },
      { id: "builder", icon: "➕", label: t("t_nav_builder") },
      { id: "ai", icon: "🤖", label: t("t_nav_ai"), badge: state.aiConfig?.configured ? "ON" : "AI" },
      { id: "grades", icon: "✅", label: t("t_nav_grades"), badge: pendingCount || "", badgeDanger: pendingCount > 0 },
      { id: "students", icon: "🎓", label: t("t_nav_students"), badge: state.students.length || "" },
      { id: "announcements", icon: "📢", label: t("t_nav_announcements") },
      { id: "settings", icon: "⚙️", label: t("t_nav_settings") }
    ];

    const titles = {
      dashboard: t("t_nav_dashboard"),
      exams: t("t_nav_exams"),
      builder: state.editingExam?.id ? (isEn() ? "Edit Exam" : "تعديل امتحان") : t("t_nav_builder"),
      ai: t("ai_title"),
      grades: t("t_nav_grades"),
      students: t("t_nav_students"),
      announcements: t("t_nav_announcements"),
      settings: t("t_nav_settings")
    };

    app().innerHTML = `
      <div class="app-shell">
        <div class="sidebar-overlay ${state.sidebarOpen ? "open" : ""}" id="sb-overlay"></div>
        <aside class="sidebar ${state.sidebarOpen ? "open" : ""}">
          <div class="brand-box">
            <img src="logo.png" alt="Queen of Math" class="brand-logo">
            <div class="brand-text">
              <strong>QUEEN OF MATH</strong>
              <span>${t("brand_sub_teacher")}</span>
            </div>
          </div>

          <nav class="nav-list">
            ${navItems.map(n => `
              <button class="nav-item ${state.page === n.id ? "active" : ""}" data-nav="${n.id}">
                <span class="nav-icon">${n.icon}</span>
                <span>${n.label}</span>
                ${n.badge ? `<span class="nav-badge ${n.badgeDanger ? "danger" : ""}">${n.badge}</span>` : ""}
              </button>
            `).join("")}
            <div style="margin-top:14px;padding:0 6px">
              <a href="${esc(studentUrl)}" target="_blank" class="nav-item" style="background:rgba(216,181,99,0.12);border:1px solid rgba(216,181,99,0.3);color:var(--gold-300)">
                <span class="nav-icon">↗</span><span>${t("open_student_site")}</span>
              </a>
            </div>
          </nav>

          <div class="sidebar-footer">
            <div class="user-chip">
              <div class="avatar">إع</div>
              <div class="user-chip-info">
                <strong>${esc(state.user.name)}</strong>
                <span>المدير العام للمنصة</span>
              </div>
            </div>
            <button class="nav-item" id="logout-btn" style="color:#fda4af">
              <span class="nav-icon">🚪</span><span>${t("logout")}</span>
            </button>
          </div>
        </aside>

        <div class="main-wrap">
          <header class="topbar">
            <div class="topbar-right">
              <button class="btn btn-outline btn-icon menu-btn" id="menu-toggle">☰</button>
              <h1 class="topbar-title">${titles[state.page] || ""}</h1>
            </div>
            <div class="topbar-left">
              <button class="btn btn-outline btn-sm lang-btn no-print" id="lang-btn">🌐 ${t("switch_lang")}</button>
              <a href="${esc(studentUrl)}" target="_blank" class="portal-link-pill no-print">🔗 ${t("student_portal_link")}</a>
              <button class="btn btn-outline btn-sm no-print" id="refresh-btn">🔄 ${t("refresh")}</button>
              <button class="btn btn-outline btn-icon no-print" id="theme-btn">${isDark ? "☀️" : "🌙"}</button>
            </div>
          </header>
          <main class="page-content" id="page-body"></main>
        </div>
      </div>
    `;

    const body = document.getElementById("page-body");
    if (state.page === "dashboard") renderDashboard(body);
    else if (state.page === "exams") renderExamsPage(body);
    else if (state.page === "builder") renderBuilderPage(body);
    else if (state.page === "ai") renderAiAgentPage(body);
    else if (state.page === "grades") renderGradesPage(body);
    else if (state.page === "students") renderStudentsPage(body);
    else if (state.page === "announcements") renderAnnouncementsPage(body);
    else if (state.page === "settings") renderSettingsPage(body);

    bindShellEvents();
    renderMath(body);
  }

  function bindShellEvents() {
    document.querySelectorAll("[data-nav]").forEach(btn => {
      btn.onclick = () => {
        const next = btn.dataset.nav;
        if (next === "builder" && state.page !== "builder") {
          state.editingExam = newEmptyExam();
        }
        state.page = next;
        state.sidebarOpen = false;
        render();
      };
    });
    const mt = document.getElementById("menu-toggle");
    if (mt) mt.onclick = () => { state.sidebarOpen = !state.sidebarOpen; render(); };
    const ov = document.getElementById("sb-overlay");
    if (ov) ov.onclick = () => { state.sidebarOpen = false; render(); };
    document.getElementById("lang-btn").onclick = () => { toggleLang(); render(); };
    document.getElementById("theme-btn").onclick = () => { QM.toggleTheme(); render(); };
    document.getElementById("refresh-btn").onclick = async () => {
      try { await loadAllData(); toast("تم تحديث البيانات"); render(); }
      catch (e) { toast(e.message, "bad"); }
    };
    document.getElementById("logout-btn").onclick = async () => {
      try { await api.post("/api/auth/logout"); } catch {}
      api.clearAuth();
      state.user = null;
      renderAuth();
    };
  }

  // ==================== DASHBOARD ====================

  function renderDashboard(body) {
    const d = state.dashboard || { stats: {}, examPerformance: [], recentSubmissions: [], topStudents: [] };
    const st = d.stats || {};

    body.innerHTML = `
      <section class="quick-banner math-pattern">
        <div>
          <h2>${t("t_welcome")}</h2>
          <p>${t("t_welcome_sub")}</p>
        </div>
        <div class="quick-actions">
          <button class="btn btn-gold" id="qa-new-exam">${t("new_exam")}</button>
          <button class="btn ai-badge" id="qa-ai-gen">${t("ai_generate_short")}</button>
          <button class="btn btn-outline" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.3)" id="qa-record-grade">${t("record_manual_grade")}</button>
          <button class="btn btn-outline" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.3)" id="qa-add-student">${t("add_student")}</button>
        </div>
      </section>

      <div class="kpi-grid">
        <div class="kpi-card teal">
          <div>
            <div class="kpi-label">${t("total_students")}</div>
            <div class="kpi-value">${st.totalStudents || 0}</div>
            <div class="kpi-sub">${st.activeStudents || 0} ${t("active")}</div>
          </div>
          <div class="kpi-icon">🎓</div>
        </div>
        <div class="kpi-card gold">
          <div>
            <div class="kpi-label">${t("exams_kpi")}</div>
            <div class="kpi-value">${st.totalExams || 0}</div>
            <div class="kpi-sub">${st.publishedExams || 0} ${t("published")} • ${st.offlineExams || 0} ${t("offline")}</div>
          </div>
          <div class="kpi-icon">📝</div>
        </div>
        <div class="kpi-card warn">
          <div>
            <div class="kpi-label">${t("pending_manual")}</div>
            <div class="kpi-value">${st.pendingReview || 0}</div>
            <div class="kpi-sub">${st.totalSubmissions || 0} total</div>
          </div>
          <div class="kpi-icon">✍️</div>
        </div>
        <div class="kpi-card ok">
          <div>
            <div class="kpi-label">${t("overall_avg")}</div>
            <div class="kpi-value">${st.avgPercentage || 0}%</div>
            <div class="kpi-sub">${t("pass_rate")} ${st.passRate || 0}%</div>
          </div>
          <div class="kpi-icon">📈</div>
        </div>
      </div>

      <div class="t-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${t("avg_by_exam")}</h3>
              <p class="card-subtitle">${isEn() ? "Quick comparison across lessons" : "مقارنة سريعة لمستوى الفهم في كل درس"}</p>
            </div>
          </div>
          <div id="t-exam-bars"></div>
        </div>
        <div class="card" style="display:flex;flex-direction:column;justify-content:center">
          <div class="card-header" style="margin-bottom:6px">
            <h3 class="card-title">${t("overall_pass")}</h3>
          </div>
          <div id="t-pass-donut"></div>
        </div>
      </div>

      <div class="t-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${t("recent_subs")}</h3>
              <p class="card-subtitle">${isEn() ? "Pending essay submissions appear first" : "التسليمات التي تحتاج تصحيح مقالي تظهر أولاً"}</p>
            </div>
            <button class="btn btn-outline btn-sm" id="go-grades">${t("view_all")} ${isEn() ? "→" : "←"}</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>${isEn() ? "Student" : "الطالب"}</th><th>${isEn() ? "Exam" : "الامتحان"}</th><th>${isEn() ? "Score" : "الدرجة"}</th><th>${isEn() ? "Status" : "الحالة"}</th><th></th></tr></thead>
              <tbody>
                ${(d.recentSubmissions || []).map(s => `
                  <tr>
                    <td style="white-space:nowrap"><strong>${esc(s.studentName || "—")}</strong><br><small style="color:var(--ink-muted)">${esc(s.studentCode || "")}</small></td>
                    <td>${esc(s.examTitle)}</td>
                    <td style="white-space:nowrap">${s.status === "pending_review" ? "—" : `<strong>${s.totalScore}</strong>/${s.maxScore}`}</td>
                    <td>${s.status === "pending_review" ? `<span class="badge badge-warn">${t("needs_grading")}</span>` : `<span class="badge badge-ok">${s.percentage}%</span>`}</td>
                    <td><button class="btn btn-sm ${s.status === "pending_review" ? "btn-gold" : "btn-outline"}" data-grade-sub="${esc(s.id)}">${s.status === "pending_review" ? t("grade_now") : t("view_edit")}</button></td>
                  </tr>
                `).join("") || `<tr><td colspan="5" style="text-align:center;color:var(--ink-muted)">—</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${t("top_platform")}</h3>
          </div>
          ${(d.topStudents || []).map(s => `
            <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line);margin-bottom:8px">
              <strong style="width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--gold-100);color:var(--gold-700);font-size:0.85rem">${s.rank <= 3 ? ["🥇","🥈","🥉"][s.rank-1] : s.rank}</strong>
              <div style="flex:1;min-width:0">
                <strong style="display:block;font-size:0.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.name)}</strong>
                <small style="color:var(--ink-muted);white-space:nowrap">${esc(tGrade(s.grade))} • ${s.examsCount} ${t("exams_word")}</small>
              </div>
              <strong style="color:var(--teal-800)">${s.avgPercentage}%</strong>
            </div>
          `).join("") || `<p style="color:var(--ink-muted)">—</p>`}
        </div>
      </div>
    `;

    QMCharts.barList(
      document.getElementById("t-exam-bars"),
      (d.examPerformance || []).map(x => ({ label: x.title, value: x.avg, count: x.count }))
    );
    QMCharts.donut(
      document.getElementById("t-pass-donut"),
      st.passRate || 0,
      isEn() ? "Pass Rate" : "نسبة النجاح",
      `${t("overall_avg")}: ${st.avgPercentage || 0}%`,
      "#15803d"
    );

    document.getElementById("qa-new-exam").onclick = () => { state.editingExam = newEmptyExam(); state.page = "builder"; render(); };
    document.getElementById("qa-ai-gen").onclick = () => { state.page = "ai"; render(); };
    document.getElementById("qa-record-grade").onclick = () => openRecordGradeModal();
    document.getElementById("qa-add-student").onclick = () => openStudentModal(null);
    document.getElementById("go-grades").onclick = () => { state.page = "grades"; render(); };
    body.querySelectorAll("[data-grade-sub]").forEach(b => b.onclick = () => openGradingModal(b.dataset.gradeSub));
  }

  // ==================== EXAMS MANAGER ====================

  function renderExamsPage(body) {
    const filtered = state.exams.filter(e => state.gradeFilter === "الكل" || e.grade === state.gradeFilter);
    body.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <select class="select" id="ex-grade-filter" style="width:auto">
            <option value="الكل">كل الصفوف</option>
            ${(state.settings.grades || []).map(g => `<option value="${esc(g)}" ${g === state.gradeFilter ? "selected" : ""}>${esc(g)}</option>`).join("")}
          </select>
        </div>
        <div class="toolbar-group">
          <button class="btn ai-badge" id="btn-go-ai-ex">${t("ai_generate_short")}</button>
          <button class="btn btn-outline" id="btn-new-offline">${t("new_offline_exam")}</button>
          <button class="btn btn-gold" id="btn-new-exam">${t("new_online_exam")}</button>
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>الامتحان</th>
                <th>الصف</th>
                <th>النوع</th>
                <th>الأسئلة / الدرجة</th>
                <th>التسليمات</th>
                <th>المتوسط</th>
                <th>الحالة</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(e => `
                <tr>
                  <td><strong>${esc(e.title)}</strong><br><small style="color:var(--ink-muted)">${esc(e.unit || "—")}</small></td>
                  <td><span class="badge badge-teal">${esc(e.grade)}</span></td>
                  <td>${e.type === "offline" ? '<span class="badge badge-gold">ورقي</span>' : '<span class="badge badge-info">أونلاين</span>'}</td>
                  <td>${e.type === "offline" ? `${e.totalMarks} درجة` : `${e.questionCount} سؤال / ${e.totalMarks} د`}</td>
                  <td><strong>${e.submissionCount || 0}</strong>${e.pendingCount ? ` <span class="badge badge-warn">${e.pendingCount} معلق</span>` : ""}</td>
                  <td><strong>${e.avgPercentage || 0}%</strong></td>
                  <td>
                    <select class="select" style="width:auto;padding:5px 10px;font-size:0.8rem" data-status-sel="${esc(e.id)}">
                      <option value="published" ${e.status === "published" ? "selected" : ""}>🟢 منشور</option>
                      <option value="draft" ${e.status === "draft" ? "selected" : ""}>🟡 مسودة</option>
                      <option value="closed" ${e.status === "closed" ? "selected" : ""}>🔴 مغلق</option>
                    </select>
                  </td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap">
                      <button class="btn btn-outline btn-sm" data-view-res="${esc(e.id)}" title="النتائج">📊</button>
                      <button class="btn btn-outline btn-sm" data-edit-ex="${esc(e.id)}" title="تعديل">✏️</button>
                      <button class="btn btn-outline btn-sm" data-dup-ex="${esc(e.id)}" title="نسخ">📋</button>
                      <button class="btn btn-danger btn-sm" data-del-ex="${esc(e.id)}" title="حذف">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("") || `<tr><td colspan="8" style="text-align:center;color:var(--ink-muted);padding:30px">لا توجد امتحانات بعد — ابدئي بإنشاء أول امتحان!</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("ex-grade-filter").onchange = (e) => { state.gradeFilter = e.target.value; renderExamsPage(body); };
    document.getElementById("btn-go-ai-ex").onclick = () => { state.page = "ai"; render(); };
    document.getElementById("btn-new-exam").onclick = () => { state.editingExam = newEmptyExam("online"); state.page = "builder"; render(); };
    document.getElementById("btn-new-offline").onclick = () => { state.editingExam = newEmptyExam("offline"); state.page = "builder"; render(); };
    body.querySelectorAll("[data-status-sel]").forEach(sel => {
      sel.onchange = async () => {
        try {
          await api.patch(`/api/teacher/exams/${encodeURIComponent(sel.dataset.statusSel)}/status`, { status: sel.value });
          await loadAllData();
          toast("تم تحديث حالة الامتحان فوراً");
          render();
        } catch (err) { toast(err.message, "bad"); }
      };
    });
    body.querySelectorAll("[data-view-res]").forEach(btn => {
      btn.onclick = () => { state.examFilter = btn.dataset.viewRes; state.page = "grades"; render(); };
    });
    body.querySelectorAll("[data-edit-ex]").forEach(btn => {
      btn.onclick = () => {
        const found = state.exams.find(x => x.id === btn.dataset.editEx);
        if (found) {
          state.editingExam = JSON.parse(JSON.stringify(found));
          state.page = "builder";
          render();
        }
      };
    });
    body.querySelectorAll("[data-dup-ex]").forEach(btn => {
      btn.onclick = async () => {
        try {
          await api.post(`/api/teacher/exams/${encodeURIComponent(btn.dataset.dupEx)}/duplicate`);
          await loadAllData();
          toast("تم نسخ الامتحان كمسودة");
          render();
        } catch (err) { toast(err.message, "bad"); }
      };
    });
    body.querySelectorAll("[data-del-ex]").forEach(btn => {
      btn.onclick = async () => {
        if (!confirm("هل أنتِ متأكدة من حذف هذا الامتحان وكل درجاته المرتبطة به؟")) return;
        try {
          await api.del(`/api/teacher/exams/${encodeURIComponent(btn.dataset.delEx)}`);
          await loadAllData();
          toast("تم حذف الامتحان");
          render();
        } catch (err) { toast(err.message, "bad"); }
      };
    });
  }

  // ==================== EXAM BUILDER ====================

  function newEmptyExam(type = "online") {
    return {
      id: null,
      title: "",
      description: "",
      grade: (state.settings.grades && state.settings.grades[1]) || "الصف الأول الثانوي",
      unit: "",
      type,
      durationMinutes: 30,
      totalMarks: type === "offline" ? 20 : 2,
      passingMarks: type === "offline" ? 10 : 1,
      status: "published",
      shuffleQuestions: false,
      allowReview: true,
      questions: type === "offline" ? [] : [newEmptyQuestion("mcq")]
    };
  }

  function newEmptyQuestion(type = "mcq") {
    return {
      id: "q_" + Math.random().toString(36).slice(2, 9),
      type,
      text: "",
      image: "",
      options: type === "tf" ? ["صح", "خطأ"] : type === "mcq" ? ["", "", "", ""] : [],
      correctIndex: 0,
      modelAnswer: "",
      marks: 2
    };
  }

  function renderBuilderPage(body) {
    const ex = state.editingExam || (state.editingExam = newEmptyExam());
    const computedTotal = ex.type === "offline"
      ? Number(ex.totalMarks || 0)
      : ex.questions.reduce((s, q) => s + Number(q.marks || 0), 0);

    body.innerHTML = `
      <div class="builder-layout">
        <div>
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h3 class="card-title">📌 البيانات الأساسية للامتحان</h3>
              <span class="badge ${ex.type === "offline" ? "badge-gold" : "badge-teal"}">${ex.type === "offline" ? "امتحان ورقي" : "امتحان أونلاين"}</span>
            </div>
            <div class="field">
              <label>عنوان الامتحان *</label>
              <input class="input" id="ex-title" value="${esc(ex.title)}" placeholder="مثال: كويز الجبر — المعادلات التربيعية">
            </div>
            <div class="field">
              <label>وصف أو تعليمات للطالب</label>
              <textarea class="textarea" id="ex-desc" style="min-height:68px" placeholder="اقرأ الأسئلة بعناية واستخدم الورقة الجانبية للحل...">${esc(ex.description || "")}</textarea>
            </div>
            <div class="input-row">
              <div class="field">
                <label>الصف الدراسي</label>
                <select class="select" id="ex-grade">
                  ${["الكل", ...(state.settings.grades || [])].map(g => `<option value="${esc(g)}" ${g === ex.grade ? "selected" : ""}>${esc(g)}</option>`).join("")}
                </select>
              </div>
              <div class="field">
                <label>الوحدة / التصنيف</label>
                <input class="input" id="ex-unit" value="${esc(ex.unit || "")}" placeholder="مثال: الوحدة الأولى — التفاضل">
              </div>
            </div>
            <div class="input-row">
              <div class="field">
                <label>نوع الامتحان</label>
                <select class="select" id="ex-type">
                  <option value="online" ${ex.type === "online" ? "selected" : ""}>أونلاين (أسئلة يحلها الطالب)</option>
                  <option value="offline" ${ex.type === "offline" ? "selected" : ""}>ورقي (لرصد درجات الحصة فقط)</option>
                </select>
              </div>
              <div class="field">
                <label>${ex.type === "offline" ? "الدرجة النهائية" : "المدة بالدقائق"}</label>
                ${ex.type === "offline"
                  ? `<input class="input" type="number" min="1" step="0.5" id="ex-total-manual" value="${ex.totalMarks || 20}">`
                  : `<input class="input" type="number" min="1" id="ex-dur" value="${ex.durationMinutes || 30}">`}
              </div>
            </div>
          </div>

          ${ex.type === "online" ? `
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px">
              <h3 style="margin:0;font-size:1.08rem;font-weight:900">❓ الأسئلة (${ex.questions.length})</h3>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn ai-badge btn-sm" id="go-ai-from-builder">${t("ai_generate_short")}</button>
                <button class="btn btn-primary btn-sm" id="add-mcq">+ ${t("mcq")}</button>
                <button class="btn btn-outline btn-sm" id="add-tf">+ ${t("tf")}</button>
                <button class="btn btn-gold btn-sm" id="add-essay">+ ${t("essay")}</button>
              </div>
            </div>

            <div id="questions-container">
              ${ex.questions.map((q, idx) => `
                <div class="q-editor-card ${q.type}" data-qidx="${idx}">
                  <div class="q-editor-head">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <span class="badge badge-teal">سؤال ${idx + 1}</span>
                      <span class="badge ${q.type === "essay" ? "badge-gold" : q.type === "tf" ? "badge-info" : "badge-teal"}">${q.type === "mcq" ? "اختيار من متعدد" : q.type === "tf" ? "صح أم خطأ" : "مقالي (تصحيح يدوي)"}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px">
                      <label style="font-size:0.8rem;font-weight:700">الدرجة:</label>
                      <input class="input" type="number" min="0.5" step="0.5" style="width:74px;padding:5px 8px" data-qmarks="${idx}" value="${q.marks}">
                      <button class="btn btn-outline btn-sm" data-qmove="${idx}:-1" ${idx === 0 ? "disabled" : ""} title="أعلى">↑</button>
                      <button class="btn btn-outline btn-sm" data-qmove="${idx}:1" ${idx === ex.questions.length - 1 ? "disabled" : ""} title="أسفل">↓</button>
                      <button class="btn btn-danger btn-sm" data-qdel="${idx}" title="حذف السؤال">حذف ✕</button>
                    </div>
                  </div>

                  <div class="math-toolbar">
                    <span style="font-size:0.75rem;color:var(--ink-muted);align-self:center;font-weight:700;margin-left:4px">إدراج رمز رياضي:</span>
                    ${MATH_SNIPPETS.map(([lbl, tex]) => `<button type="button" class="math-chip" data-snip="${idx}" data-tex="${esc(tex)}">${lbl}</button>`).join("")}
                  </div>
                  <div class="field" style="margin-bottom:8px">
                    <textarea class="textarea" dir="auto" style="min-height:70px" data-qtext="${idx}" placeholder="اكتبي نص السؤال هنا... (يمكنك استخدام أزرار الرموز أعلاه لكتابة المعادلات)">${esc(q.text)}</textarea>
                    <div class="math-preview" id="mp-${idx}">${esc(q.text) || '<span style="color:var(--ink-soft);font-size:0.82rem">معاينة السؤال والمعادلات ستظهر هنا...</span>'}</div>
                  </div>

                  <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap">
                    <label class="btn btn-outline btn-sm" style="cursor:pointer">
                      🖼️ إرفاق صورة / رسم بياني
                      <input type="file" accept="image/*" hidden data-qimg="${idx}">
                    </label>
                    ${q.image ? `<img src="${esc(api.assetUrl(q.image))}" style="height:44px;border-radius:8px;border:1px solid var(--line)"><button class="btn btn-danger btn-sm" data-qimgdel="${idx}">إزالة الصورة</button>` : ""}
                  </div>

                  ${q.type !== "essay" ? `
                    <div style="margin-bottom:10px">
                      <div style="font-size:0.82rem;font-weight:800;margin-bottom:7px;color:var(--ink-muted)">الاختيارات (حددي الإجابة الصحيحة بالدائرة الخضراء):</div>
                      ${(q.options || []).map((opt, oi) => `
                        <div class="opt-row">
                          <input type="radio" name="correct_${idx}" value="${oi}" ${Number(q.correctIndex) === oi ? "checked" : ""} data-qcorr="${idx}:${oi}" title="إجابة صحيحة">
                          <input class="input" style="padding:8px 12px" data-qopt="${idx}:${oi}" value="${esc(opt)}" placeholder="الاختيار ${oi + 1}" ${q.type === "tf" ? "readonly" : ""}>
                          ${q.type === "mcq" && q.options.length > 2 ? `<button class="btn btn-ghost btn-sm" data-qoptdel="${idx}:${oi}">✕</button>` : ""}
                        </div>
                      `).join("")}
                      ${q.type === "mcq" && q.options.length < 6 ? `<button class="btn btn-ghost btn-sm" data-qoptadd="${idx}">+ إضافة اختيار</button>` : ""}
                    </div>
                  ` : ""}

                  <div class="field" style="margin-bottom:0">
                    <label>الإجابة النموذجية / الشرح (يظهر للطالب عند المراجعة):</label>
                    <input class="input" data-qmodel="${idx}" value="${esc(q.modelAnswer || "")}" placeholder="مثال: باستخدام القانون العام أو التحليل...">
                  </div>
                </div>
              `).join("")}
            </div>
          ` : `
            <div class="card" style="text-align:center;background:var(--gold-50);border-style:dashed;border-color:var(--gold-500)">
              <div style="font-size:2.4rem;margin-bottom:6px">📄</div>
              <h3 style="margin:0 0 6px">امتحان ورقي / حصة</h3>
              <p style="margin:0;color:var(--ink-muted);font-size:0.9rem">بعد الحفظ، يمكنك الدخول إلى قسم «رصد وتصحيح الدرجات» وإدخال درجة كل طالب مباشرة لتظهر في حسابه والمنحنى الخاص به!</p>
            </div>
          `}
        </div>

        <aside class="card" style="position:sticky;top:88px">
          <h3 class="card-title" style="margin-bottom:14px">⚙️ إعدادات النشر</h3>
          <div style="background:var(--teal-50);padding:14px;border-radius:13px;text-align:center;margin-bottom:14px">
            <div style="font-size:0.8rem;color:var(--ink-muted);font-weight:700">مجموع الدرجات</div>
            <div style="font-size:2rem;font-weight:900;color:var(--teal-800)" id="builder-total-disp">${computedTotal}</div>
          </div>

          <div class="field">
            <label>حالة الامتحان</label>
            <select class="select" id="ex-status">
              <option value="published" ${ex.status === "published" ? "selected" : ""}>🟢 منشور للطلاب فوراً</option>
              <option value="draft" ${ex.status === "draft" ? "selected" : ""}>🟡 مسودة (مخفي)</option>
              <option value="closed" ${ex.status === "closed" ? "selected" : ""}>🔴 مغلق</option>
            </select>
          </div>
          <div class="field">
            <label>درجة النجاح</label>
            <input class="input" type="number" min="0" step="0.5" id="ex-pass" value="${ex.passingMarks ?? Math.round(computedTotal / 2)}">
          </div>

          ${ex.type === "online" ? `
            <div class="switch-row">
              <span>ترتيب عشوائي للأسئلة</span>
              <input type="checkbox" id="ex-shuffle" ${ex.shuffleQuestions ? "checked" : ""}>
            </div>
            <div class="switch-row">
              <span>السماح بمراجعة الإجابات</span>
              <input type="checkbox" id="ex-review" ${ex.allowReview !== false ? "checked" : ""}>
            </div>
          ` : ""}

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">
            <button class="btn btn-gold btn-lg" id="save-exam-btn">💾 ${ex.id ? "حفظ التعديلات" : "حفظ ونشر الامتحان"}</button>
            <button class="btn btn-outline" id="cancel-exam-btn">إلغاء والعودة</button>
          </div>
        </aside>
      </div>
    `;

    // Bind metadata
    document.getElementById("ex-title").oninput = e => ex.title = e.target.value;
    document.getElementById("ex-desc").oninput = e => ex.description = e.target.value;
    document.getElementById("ex-grade").onchange = e => ex.grade = e.target.value;
    document.getElementById("ex-unit").oninput = e => ex.unit = e.target.value;
    document.getElementById("ex-status").onchange = e => ex.status = e.target.value;
    document.getElementById("ex-pass").oninput = e => ex.passingMarks = Number(e.target.value);
    document.getElementById("ex-type").onchange = e => {
      ex.type = e.target.value;
      if (ex.type === "online" && !ex.questions.length) ex.questions.push(newEmptyQuestion("mcq"));
      renderBuilderPage(body);
    };
    const dm = document.getElementById("ex-dur");
    if (dm) dm.oninput = e => ex.durationMinutes = Number(e.target.value);
    const tm = document.getElementById("ex-total-manual");
    if (tm) tm.oninput = e => { ex.totalMarks = Number(e.target.value); document.getElementById("builder-total-disp").textContent = ex.totalMarks; };
    const sh = document.getElementById("ex-shuffle");
    if (sh) sh.onchange = e => ex.shuffleQuestions = e.target.checked;
    const rv = document.getElementById("ex-review");
    if (rv) rv.onchange = e => ex.allowReview = e.target.checked;

    const addQ = (type) => { ex.questions.push(newEmptyQuestion(type)); renderBuilderPage(body); };
    const gab = document.getElementById("go-ai-from-builder"); if (gab) gab.onclick = () => { state.page = "ai"; render(); };
    const am = document.getElementById("add-mcq"); if (am) am.onclick = () => addQ("mcq");
    const at = document.getElementById("add-tf"); if (at) at.onclick = () => addQ("tf");
    const ae = document.getElementById("add-essay"); if (ae) ae.onclick = () => addQ("essay");

    body.querySelectorAll("[data-qtext]").forEach(el => {
      el.oninput = () => {
        const i = Number(el.dataset.qtext);
        ex.questions[i].text = el.value;
        const pv = document.getElementById("mp-" + i);
        if (pv) { pv.textContent = el.value; renderMath(pv); }
      };
    });
    body.querySelectorAll("[data-snip]").forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.snip);
        const ta = body.querySelector(`[data-qtext="${i}"]`);
        const tex = btn.dataset.tex;
        const s = ta.selectionStart, e = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + tex + ta.value.slice(e);
        ex.questions[i].text = ta.value;
        const pv = document.getElementById("mp-" + i);
        pv.textContent = ta.value;
        renderMath(pv);
        ta.focus();
      };
    });
    body.querySelectorAll("[data-qmarks]").forEach(el => {
      el.oninput = () => {
        ex.questions[Number(el.dataset.qmarks)].marks = Math.max(0.5, Number(el.value || 1));
        const tot = ex.questions.reduce((s, q) => s + Number(q.marks || 0), 0);
        document.getElementById("builder-total-disp").textContent = tot;
      };
    });
    body.querySelectorAll("[data-qmove]").forEach(btn => {
      btn.onclick = () => {
        const [i, d] = btn.dataset.qmove.split(":").map(Number);
        const j = i + d;
        if (j < 0 || j >= ex.questions.length) return;
        [ex.questions[i], ex.questions[j]] = [ex.questions[j], ex.questions[i]];
        renderBuilderPage(body);
      };
    });
    body.querySelectorAll("[data-qdel]").forEach(btn => {
      btn.onclick = () => {
        ex.questions.splice(Number(btn.dataset.qdel), 1);
        renderBuilderPage(body);
      };
    });
    body.querySelectorAll("[data-qcorr]").forEach(r => {
      r.onchange = () => {
        const [i, oi] = r.dataset.qcorr.split(":").map(Number);
        ex.questions[i].correctIndex = oi;
      };
    });
    body.querySelectorAll("[data-qopt]").forEach(inp => {
      inp.oninput = () => {
        const [i, oi] = inp.dataset.qopt.split(":").map(Number);
        ex.questions[i].options[oi] = inp.value;
      };
    });
    body.querySelectorAll("[data-qoptadd]").forEach(btn => {
      btn.onclick = () => { ex.questions[Number(btn.dataset.qoptadd)].options.push(""); renderBuilderPage(body); };
    });
    body.querySelectorAll("[data-qoptdel]").forEach(btn => {
      btn.onclick = () => {
        const [i, oi] = btn.dataset.qoptdel.split(":").map(Number);
        ex.questions[i].options.splice(oi, 1);
        if (ex.questions[i].correctIndex >= ex.questions[i].options.length) ex.questions[i].correctIndex = 0;
        renderBuilderPage(body);
      };
    });
    body.querySelectorAll("[data-qmodel]").forEach(inp => {
      inp.oninput = () => ex.questions[Number(inp.dataset.qmodel)].modelAnswer = inp.value;
    });
    body.querySelectorAll("[data-qimg]").forEach(inp => {
      inp.onchange = () => {
        const i = Number(inp.dataset.qimg);
        const file = inp.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const res = await api.post("/api/teacher/upload", { filename: file.name, dataUrl: reader.result });
            ex.questions[i].image = res.url;
            toast("تم رفع صورة السؤال بنجاح");
            renderBuilderPage(body);
          } catch (err) { toast(err.message, "bad"); }
        };
        reader.readAsDataURL(file);
      };
    });
    body.querySelectorAll("[data-qimgdel]").forEach(btn => {
      btn.onclick = () => { ex.questions[Number(btn.dataset.qimgdel)].image = ""; renderBuilderPage(body); };
    });

    document.getElementById("cancel-exam-btn").onclick = () => { state.page = "exams"; render(); };
    document.getElementById("save-exam-btn").onclick = async () => {
      if (!ex.title.trim()) return toast("الرجاء إدخال عنوان الامتحان", "bad");
      if (ex.type === "online") {
        const validQs = ex.questions.filter(q => q.text.trim());
        if (!validQs.length) return toast("أضيفي سؤالاً واحداً على الأقل", "bad");
        ex.questions = validQs;
      }
      try {
        if (ex.id) {
          await api.put(`/api/teacher/exams/${encodeURIComponent(ex.id)}`, ex);
          toast("تم حفظ تعديلات الامتحان بنجاح");
        } else {
          await api.post("/api/teacher/exams", ex);
          toast("تم إنشاء الامتحان وربطه بموقع الطلاب بنجاح! 🎉");
        }
        await loadAllData();
        state.page = "exams";
        render();
      } catch (err) { toast(err.message, "bad"); }
    };

    renderMath(body);
  }

  // ==================== GRADES & MANUAL GRADING ====================

  function renderGradesPage(body) {
    const q = state.subSearch.trim().toLowerCase();
    const filtered = state.submissions.filter(s => {
      if (state.examFilter && s.examId !== state.examFilter) return false;
      if (state.subStatusFilter !== "all" && s.status !== state.subStatusFilter) return false;
      if (q && !((s.studentName || "") + " " + (s.studentCode || "") + " " + s.examTitle).toLowerCase().includes(q)) return false;
      return true;
    });

    body.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <select class="select" id="g-exam-filter" style="width:auto">
            <option value="">كل الامتحانات</option>
            ${state.exams.map(e => `<option value="${esc(e.id)}" ${e.id === state.examFilter ? "selected" : ""}>${esc(e.title)}</option>`).join("")}
          </select>
          <select class="select" id="g-status-filter" style="width:auto">
            <option value="all" ${state.subStatusFilter === "all" ? "selected" : ""}>كل الحالات</option>
            <option value="pending_review" ${state.subStatusFilter === "pending_review" ? "selected" : ""}>⏳ قيد التصحيح اليدوي</option>
            <option value="graded" ${state.subStatusFilter === "graded" ? "selected" : ""}>✅ تم التصحيح</option>
          </select>
          <input class="input" id="g-search" style="width:200px" placeholder="🔍 اسم أو كود الطالب..." value="${esc(state.subSearch)}">
        </div>
        <div class="toolbar-group no-print">
          <button class="btn btn-gold" id="btn-record-grade">+ رصد درجة يدوية / ورقية</button>
          <button class="btn btn-outline" id="btn-export-grades">📥 تصدير Excel</button>
          <button class="btn btn-outline" onclick="window.print()">🖨 طباعة</button>
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>الطالب</th>
                <th>الامتحان</th>
                <th>النوع</th>
                <th>الدرجة</th>
                <th>النسبة</th>
                <th>التقدير</th>
                <th>التاريخ</th>
                <th class="no-print">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(s => {
                const gb = gradeBadge(s.percentage);
                return `
                  <tr>
                    <td><strong>${esc(s.studentName || "—")}</strong><br><small style="color:var(--ink-muted)">${esc(s.studentCode || "")} • ${esc(s.studentGrade || "")}</small></td>
                    <td><strong>${esc(s.examTitle)}</strong>${s.teacherFeedback ? `<br><small style="color:var(--gold-700)">💬 ${esc(s.teacherFeedback)}</small>` : ""}</td>
                    <td>${s.isOffline ? '<span class="badge badge-gold">ورقي</span>' : '<span class="badge badge-teal">أونلاين</span>'}</td>
                    <td>${s.status === "pending_review" ? `<span class="badge badge-warn">معلق</span>` : `<strong>${s.totalScore}</strong> / ${s.maxScore}`}</td>
                    <td><strong>${s.status === "pending_review" ? "—" : s.percentage + "%"}</strong></td>
                    <td>${s.status === "pending_review" ? '<span class="badge badge-warn">تصحيح مقالي</span>' : `<span class="badge ${gb.cls}">${gb.label}</span>`}</td>
                    <td>${formatDate(s.submittedAt)}</td>
                    <td class="no-print">
                      <div style="display:flex;gap:5px">
                        <button class="btn btn-sm ${s.status === "pending_review" ? "btn-gold" : "btn-outline"}" data-grade-sub="${esc(s.id)}">${s.status === "pending_review" ? "تصحيح" : "تعديل الدرجة"}</button>
                        <button class="btn btn-danger btn-sm" data-del-sub="${esc(s.id)}" title="حذف للسماح بإعادة الامتحان">🔄</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("") || `<tr><td colspan="8" style="text-align:center;color:var(--ink-muted);padding:32px">لا توجد نتائج مطابقة للفلتر</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("g-exam-filter").onchange = e => { state.examFilter = e.target.value; renderGradesPage(body); };
    document.getElementById("g-status-filter").onchange = e => { state.subStatusFilter = e.target.value; renderGradesPage(body); };
    const gs = document.getElementById("g-search");
    gs.oninput = () => { state.subSearch = gs.value; renderGradesPage(body); const n = document.getElementById("g-search"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    document.getElementById("btn-record-grade").onclick = () => openRecordGradeModal();
    document.getElementById("btn-export-grades").onclick = () => {
      exportCsv("queen-of-math-grades.csv",
        ["كود الطالب", "اسم الطالب", "الصف", "الامتحان", "النوع", "الدرجة", "الدرجة العظمى", "النسبة %", "الحالة", "ملاحظة المدرس", "التاريخ"],
        filtered.map(s => [s.studentCode, s.studentName, s.studentGrade, s.examTitle, s.isOffline ? "ورقي" : "أونلاين", s.totalScore, s.maxScore, s.percentage, s.status === "pending_review" ? "معلق" : "مصحح", s.teacherFeedback, formatDate(s.submittedAt)])
      );
      toast("تم تصدير ملف الدرجات بنجاح");
    };
    body.querySelectorAll("[data-grade-sub]").forEach(b => b.onclick = () => openGradingModal(b.dataset.gradeSub));
    body.querySelectorAll("[data-del-sub]").forEach(b => {
      b.onclick = async () => {
        if (!confirm("حذف هذه النتيجة سيسمح للطالب بإعادة حل الامتحان من جديد. متابعة؟")) return;
        try {
          await api.del(`/api/teacher/submissions/${encodeURIComponent(b.dataset.delSub)}`);
          await loadAllData();
          toast("تم حذف النتيجة ويمكن للطالب إعادة المحاولة");
          render();
        } catch (err) { toast(err.message, "bad"); }
      };
    });
  }

  async function openGradingModal(subId) {
    try {
      const payload = await api.get(`/api/teacher/submissions/${encodeURIComponent(subId)}`);
      const sub = payload.submission;
      const stu = payload.student || {};
      const exam = payload.exam;
      const qs = payload.reviewQuestions || [];
      const isOffline = sub.isOffline || !qs.length;

      showModal(`رصد وتصحيح: ${stu.name || "طالب"} — ${exam.title}`, `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;background:var(--teal-50);padding:12px 16px;border-radius:12px;margin-bottom:16px">
          <div>
            <strong>${esc(stu.name || "")}</strong> <span class="badge badge-gold">${esc(stu.studentCode || "")}</span>
            <div style="font-size:0.8rem;color:var(--ink-muted)">${esc(stu.grade || "")} • ${formatDateTime(sub.submittedAt)}</div>
          </div>
          <div style="font-size:1.3rem;font-weight:900;color:var(--teal-800)">الدرجة الحالية: ${sub.totalScore} / ${sub.maxScore}</div>
        </div>

        ${isOffline ? `
          <div class="input-row">
            <div class="field">
              <label>الدرجة من ${exam.totalMarks}</label>
              <input class="input" type="number" id="gm-total" min="0" step="0.5" value="${sub.totalScore}">
            </div>
            <div class="field">
              <label>بونص إضافي (اختياري)</label>
              <input class="input" type="number" id="gm-bonus" step="0.5" value="${sub.manualBonus || 0}">
            </div>
          </div>
        ` : `
          <div id="gm-questions">
            ${qs.map((q, i) => {
              const sc = q.score || {};
              const ans = q.studentAnswer || {};
              const studentAnsText = q.type === "essay"
                ? (ans.text || "لم يجب الطالب")
                : (ans.optionIndex !== undefined && q.options[ans.optionIndex] !== undefined ? q.options[ans.optionIndex] : "لم يجب الطالب");
              return `
                <div class="grade-q-card ${sc.pending ? "pending" : ""}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                    <strong>${isEn() ? "Q" : "س"}${i + 1}: ${esc(q.text)}</strong>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      ${q.type === "essay" ? `<button type="button" class="btn ai-badge btn-sm" data-ai-suggest="${esc(q.id)}">${t("ai_suggest_btn")}</button>` : ""}
                      <label style="font-size:0.8rem;font-weight:800">${isEn() ? "Score:" : "الدرجة:"}</label>
                      <input class="input" type="number" min="0" max="${q.marks}" step="0.5" style="width:74px;padding:5px 8px" data-gm-score="${esc(q.id)}" value="${sc.earned ?? 0}">
                      <span style="font-size:0.84rem;font-weight:700">/ ${q.marks}</span>
                    </div>
                  </div>
                  <div style="font-size:0.9rem;background:var(--surface);padding:9px 12px;border-radius:9px;margin-bottom:6px">
                    <strong>إجابة الطالب:</strong><br>${esc(studentAnsText).replace(/\n/g, "<br>")}
                  </div>
                  ${q.type !== "essay" ? `<div style="font-size:0.82rem;color:var(--ok)"><strong>الإجابة الصحيحة:</strong> ${esc(q.options[q.correctIndex] || "")}</div>` : ""}
                  ${q.modelAnswer ? `<div style="font-size:0.82rem;color:var(--ink-muted);margin-top:3px"><strong>النموذج:</strong> ${esc(q.modelAnswer)}</div>` : ""}
                  <input class="input" style="margin-top:8px;padding:7px 10px;font-size:0.84rem" data-gm-note="${esc(q.id)}" value="${esc(sc.note || "")}" placeholder="تعليق اختياري على هذا السؤال...">
                </div>
              `;
            }).join("")}
          </div>
          <div class="field">
            <label>بونص / درجة إضافية (يمكن تركها 0 أو قيمة سالبة للخصم)</label>
            <input class="input" type="number" id="gm-bonus" step="0.5" value="${sub.manualBonus || 0}">
          </div>
        `}

        <div class="field">
          <label>رسالة وملاحظة تشجيعية للطالب (تظهر في داشبورد الطالب)</label>
          <textarea class="textarea" id="gm-feedback" placeholder="مثال: أحسنتِ يا بطلة! ركزي فقط في خطوة التحليل...">${esc(sub.teacherFeedback || "")}</textarea>
        </div>
      `, `
        ${!isOffline && qs.some(q => q.type === "essay") ? `<button class="btn ai-badge" id="gm-ai-all" style="margin-inline-end:auto">${t("ai_grade_this_btn")}</button>` : ""}
        <button class="btn btn-outline" onclick="document.getElementById('modal-root').innerHTML=''">${t("cancel")}</button>
        <button class="btn btn-gold" id="gm-save">💾 ${isEn() ? "Save & Publish Grade" : "حفظ واعتماد الدرجة"}</button>
      `, true);
      renderMath(modalRoot());

      modalRoot().querySelectorAll("[data-ai-suggest]").forEach(btn => {
        btn.onclick = async () => {
          const qid = btn.dataset.aiSuggest;
          const q = qs.find(x => x.id === qid);
          if (!q) return;
          const oldTxt = btn.textContent;
          btn.disabled = true;
          btn.textContent = isEn() ? "Thinking..." : "جاري التصحيح...";
          try {
            const res = await api.post("/api/teacher/ai/grade-question", {
              questionText: q.text,
              modelAnswer: q.modelAnswer || "",
              maxMarks: q.marks,
              studentAnswer: (q.studentAnswer && q.studentAnswer.text) || "",
              lang: getLang()
            });
            const scEl = modalRoot().querySelector(`[data-gm-score="${qid}"]`);
            const ntEl = modalRoot().querySelector(`[data-gm-note="${qid}"]`);
            if (scEl) scEl.value = res.earned;
            if (ntEl) ntEl.value = res.note || "";
            toast(isEn() ? `AI suggested ${res.earned}/${q.marks}` : `اقترح الذكاء الاصطناعي ${res.earned} / ${q.marks}`);
          } catch (err) { toast(err.message, "bad"); }
          finally { btn.disabled = false; btn.textContent = oldTxt; }
        };
      });

      const gmAiAll = document.getElementById("gm-ai-all");
      if (gmAiAll) {
        gmAiAll.onclick = async () => {
          gmAiAll.disabled = true;
          gmAiAll.textContent = isEn() ? "AI Grading..." : "جاري تصحيح المقالي...";
          try {
            await api.post(`/api/teacher/ai/grade-submission/${encodeURIComponent(subId)}`, { lang: getLang() });
            closeModal();
            await loadAllData();
            toast(isEn() ? "AI graded & published!" : "تم تصحيح المقالي بالذكاء الاصطناعي ونشر الدرجة فوراً! 🤖");
            render();
          } catch (err) {
            toast(err.message, "bad");
            gmAiAll.disabled = false;
            gmAiAll.textContent = t("ai_grade_this_btn");
          }
        };
      }

      document.getElementById("gm-save").onclick = async () => {
        try {
          const payloadOut = {
            manualBonus: Number(document.getElementById("gm-bonus")?.value || 0),
            teacherFeedback: document.getElementById("gm-feedback").value.trim()
          };
          if (isOffline) {
            payloadOut.totalScore = Number(document.getElementById("gm-total").value || 0);
          } else {
            const qScores = {};
            qs.forEach(q => {
              const scEl = modalRoot().querySelector(`[data-gm-score="${q.id}"]`);
              const ntEl = modalRoot().querySelector(`[data-gm-note="${q.id}"]`);
              const earned = Number(scEl?.value || 0);
              qScores[q.id] = {
                earned,
                max: q.marks,
                correct: earned >= q.marks,
                pending: false,
                note: ntEl?.value || ""
              };
            });
            payloadOut.questionScores = qScores;
          }
          await api.patch(`/api/teacher/submissions/${encodeURIComponent(subId)}/grade`, payloadOut);
          closeModal();
          await loadAllData();
          toast("تم حفظ واعتماد الدرجة وظهرت للطالب فوراً ✅");
          render();
        } catch (err) { toast(err.message, "bad"); }
      };
    } catch (err) { toast(err.message, "bad"); }
  }

  function openRecordGradeModal() {
    if (!state.exams.length || !state.students.length) {
      return toast("تأكدي من وجود امتحان واحد وطالب واحد على الأقل أولاً", "warn");
    }
    showModal("رصد درجة يدوية / امتحان ورقي", `
      <form id="rec-grade-form">
        <div class="field">
          <label>اختر الامتحان</label>
          <select class="select" name="examId" id="rg-exam">
            ${state.exams.map(e => `<option value="${esc(e.id)}" data-max="${e.totalMarks}">${esc(e.title)} (${e.totalMarks} درجة — ${e.type === "offline" ? "ورقي" : "أونلاين"})</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>اختر الطالب</label>
          <select class="select" name="studentId">
            ${state.students.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.studentCode)}) — ${esc(s.grade)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>الدرجة الحاصل عليها <span id="rg-max-lbl"></span></label>
          <input class="input" type="number" name="score" step="0.5" min="0" required placeholder="مثال: 18">
        </div>
        <div class="field">
          <label>ملاحظة للطالب (اختياري)</label>
          <textarea class="textarea" name="feedback" placeholder="مجهود ممتاز يا بطل!"></textarea>
        </div>
      </form>
    `, `
      <button class="btn btn-outline" onclick="document.getElementById('modal-root').innerHTML=''">إلغاء</button>
      <button class="btn btn-gold" id="rg-save">✅ رصد الدرجة الآن</button>
    `);
    const updMax = () => {
      const opt = document.getElementById("rg-exam").selectedOptions[0];
      document.getElementById("rg-max-lbl").textContent = `(من ${opt?.dataset.max || 10})`;
    };
    updMax();
    document.getElementById("rg-exam").onchange = updMax;
    document.getElementById("rg-save").onclick = async () => {
      const fd = new FormData(document.getElementById("rec-grade-form"));
      try {
        await api.post("/api/teacher/grades/record", {
          examId: fd.get("examId"),
          studentId: fd.get("studentId"),
          score: Number(fd.get("score")),
          feedback: fd.get("feedback")
        });
        closeModal();
        await loadAllData();
        toast("تم رصد الدرجة وربطها بحساب الطالب فوراً ✅");
        render();
      } catch (err) { toast(err.message, "bad"); }
    };
  }

  // ==================== AI AGENT ASSISTANT PAGE ====================

  function renderAiAgentPage(body) {
    const cfg = state.aiConfig || {};
    const pendingSubs = state.submissions.filter(s => s.status === "pending_review");
    const grades = state.settings.grades || [];
    const gen = state.aiGenerated;

    body.innerHTML = `
      <div class="quick-banner math-pattern" style="background:linear-gradient(125deg,#1e1b4b,var(--teal-900) 58%,var(--teal-700))">
        <div>
          <h2>${t("ai_title")}</h2>
          <p>${t("ai_subtitle")}</p>
        </div>
        <span class="badge ${cfg.configured ? "badge-ok" : "badge-warn"}" style="font-size:0.86rem;padding:7px 14px">
          ${cfg.configured ? t("ai_connected") : t("ai_not_connected")}
        </span>
      </div>

      <div class="t-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${t("ai_gen_card")}</h3>
          </div>

          <div class="dropzone" id="ai-dropzone">
            <div style="font-size:2.2rem;margin-bottom:6px">📎</div>
            <strong style="display:block;margin-bottom:4px">${t("ai_upload_hint")}</strong>
            <small style="color:var(--ink-muted)">PNG, JPG, WEBP, PDF, TXT, CSV</small>
            <input type="file" id="ai-file-input" multiple accept="image/*,.pdf,.txt,.csv,.md" hidden>
          </div>
          ${state.aiFiles.length ? `
            <div class="file-chip-list">
              ${state.aiFiles.map((f, i) => `
                <div class="file-chip">
                  <span>${f.mimeType.startsWith("image/") ? "🖼️" : f.mimeType.includes("pdf") ? "📕" : "📄"} ${esc(f.name)}</span>
                  <button type="button" class="btn btn-ghost btn-sm" style="padding:1px 6px" data-rm-aifile="${i}">✕</button>
                </div>
              `).join("")}
            </div>
          ` : ""}

          <div class="field" style="margin-top:16px">
            <label>${t("ai_prompt_lbl")}</label>
            <textarea class="textarea" id="ai-prompt" placeholder="${isEn() ? "e.g. Create a trigonometry quiz on the unit circle with step-by-step solutions..." : "مثال: اعملي امتحان على المصفوفات والمحددات أو استخرج الأسئلة من الصورة المرفقة مع الحل النموذجي..."}"></textarea>
          </div>

          <div class="input-row">
            <div class="field">
              <label>${t("grade_level")}</label>
              <select class="select" id="ai-grade">${grades.map(g => `<option value="${esc(g)}">${esc(tGrade(g))}</option>`).join("")}</select>
            </div>
            <div class="field">
              <label>${t("ai_q_count")}</label>
              <input class="input" type="number" id="ai-count" min="1" max="25" value="5">
            </div>
          </div>

          <div class="input-row">
            <div class="field">
              <label>${t("ai_difficulty")}</label>
              <select class="select" id="ai-diff">
                <option value="easy">${t("ai_diff_easy")}</option>
                <option value="medium" selected>${t("ai_diff_med")}</option>
                <option value="hard">${t("ai_diff_hard")}</option>
              </select>
            </div>
            <div class="field">
              <label>${t("ai_out_lang")}</label>
              <select class="select" id="ai-outlang">
                <option value="ar" ${getLang() === "ar" ? "selected" : ""}>العربية</option>
                <option value="en" ${getLang() === "en" ? "selected" : ""}>English</option>
              </select>
            </div>
          </div>

          <div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:16px;font-size:0.88rem;font-weight:700">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="ai-t-mcq" checked> ${t("mcq")}</label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="ai-t-tf" checked> ${t("tf")}</label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="ai-t-essay" checked> ${t("essay")}</label>
          </div>

          <button class="btn ai-badge btn-lg" style="width:100%" id="ai-gen-btn" ${state.aiBusy ? "disabled" : ""}>
            ${state.aiBusy ? (isEn() ? "⏳ Generating questions with AI..." : "⏳ جاري تحليل الملف وتوليد الأسئلة بالذكاء الاصطناعي...") : t("ai_generate_btn")}
          </button>
        </div>

        <div style="display:flex;flex-direction:column;gap:18px">
          <div class="card">
            <div class="card-header"><h3 class="card-title">${t("ai_settings_card")}</h3></div>
            <div class="field">
              <label>${t("ai_api_key")}</label>
              <input class="input" type="password" dir="ltr" id="ai-key-inp" value="${esc(cfg.apiKeyMasked || "")}" placeholder="AIzaSy...">
              <small>${isEn() ? "Get a free key from" : "احصلي على مفتاح مجاني من"} <a href="https://aistudio.google.com/apikey" target="_blank" style="color:var(--teal-700);font-weight:800;text-decoration:underline">Google AI Studio</a></small>
            </div>
            <div class="field">
              <label>${t("ai_model")}</label>
              <select class="select" dir="ltr" id="ai-model-sel">
                <option value="gemini-2.5-flash" ${cfg.model === "gemini-2.5-flash" ? "selected" : ""}>gemini-2.5-flash (Recommended)</option>
                <option value="gemini-2.5-pro" ${cfg.model === "gemini-2.5-pro" ? "selected" : ""}>gemini-2.5-pro (Best Math Reasoning)</option>
                <option value="gemini-2.0-flash" ${cfg.model === "gemini-2.0-flash" ? "selected" : ""}>gemini-2.0-flash</option>
              </select>
            </div>
            <div class="field">
              <label>${t("ai_tone")}</label>
              <input class="input" id="ai-tone-inp" value="${esc(cfg.gradingTone || "")}" placeholder="${isEn() ? "e.g. Give partial credit for correct steps" : "مثال: أعطي نصف الدرجة لو الخطوات صحيحة حتى لو الناتج النهائي فيه غلطة إشارة"}">
            </div>
            <div class="switch-row" style="margin-bottom:14px">
              <span>${t("ai_auto_grade_toggle")}</span>
              <input type="checkbox" id="ai-auto-chk" ${cfg.autoGradeOnSubmit ? "checked" : ""}>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-gold" style="flex:1" id="ai-save-cfg">💾 ${t("save")}</button>
              <button class="btn btn-outline" id="ai-test-cfg">${t("ai_test_btn")}</button>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">${t("ai_bulk_grade_card")}</h3></div>
            <p style="margin:0 0 14px;color:var(--ink-muted);font-size:0.9rem">
              ${isEn()
                ? `Currently <strong>${pendingSubs.length}</strong> submission(s) waiting for essay grading.`
                : `يوجد حالياً <strong>${pendingSubs.length}</strong> تسليم بانتظار تصحيح الأسئلة المقالية.`}
            </p>
            <button class="btn btn-primary" style="width:100%" id="ai-grade-all-btn" ${!pendingSubs.length ? "disabled" : ""}>
              ⚡ ${isEn() ? `Auto-Grade All (${pendingSubs.length})` : `تصحيح الكل بالذكاء الاصطناعي (${pendingSubs.length})`}
            </button>
          </div>
        </div>
      </div>

      ${gen ? `
        <div class="card" style="margin-top:18px;border:2px solid var(--gold-500)">
          <div class="card-header">
            <div>
              <h3 class="card-title">✨ ${esc(gen.title || (isEn() ? "Generated Exam" : "الامتحان المقترح"))}</h3>
              <p class="card-subtitle">${esc(gen.unit || "")} • ${(gen.questions || []).length} ${t("questions")}</p>
            </div>
            <button class="btn btn-gold" id="ai-send-builder">${t("ai_load_to_builder")}</button>
          </div>
          ${(gen.questions || []).map((q, i) => `
            <div class="grade-q-card">
              <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap">
                <strong>${isEn() ? "Q" : "س"}${i + 1}: ${esc(q.text)}</strong>
                <span class="badge badge-gold">${q.type === "mcq" ? t("mcq") : q.type === "tf" ? t("tf") : t("essay")} • ${q.marks || 2} ${t("marks")}</span>
              </div>
              ${(q.options || []).length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">${q.options.map((o, oi) => `<span class="badge ${oi === Number(q.correctIndex) ? "badge-ok" : "badge-teal"}">${oi === Number(q.correctIndex) ? "✓ " : ""}${esc(o)}</span>`).join("")}</div>` : ""}
              ${q.modelAnswer ? `<div style="font-size:0.84rem;color:var(--ink-muted)"><strong>${isEn() ? "Solution:" : "الحل النموذجي:"}</strong> ${esc(q.modelAnswer)}</div>` : ""}
            </div>
          `).join("")}
        </div>
      ` : ""}
    `;

    // File Upload Handling
    const dz = document.getElementById("ai-dropzone");
    const fi = document.getElementById("ai-file-input");
    dz.onclick = () => fi.click();
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add("drag"); };
    dz.ondragleave = () => dz.classList.remove("drag");
    dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove("drag"); addAiFiles(e.dataTransfer.files, body); };
    fi.onchange = () => addAiFiles(fi.files, body);
    body.querySelectorAll("[data-rm-aifile]").forEach(b => {
      b.onclick = () => { state.aiFiles.splice(Number(b.dataset.rmAifile), 1); renderAiAgentPage(body); };
    });

    document.getElementById("ai-save-cfg").onclick = async () => {
      try {
        await api.put("/api/teacher/ai/config", {
          apiKey: document.getElementById("ai-key-inp").value.trim(),
          model: document.getElementById("ai-model-sel").value,
          gradingTone: document.getElementById("ai-tone-inp").value.trim(),
          autoGradeOnSubmit: document.getElementById("ai-auto-chk").checked,
          defaultLang: getLang()
        });
        state.aiConfig = await api.get("/api/teacher/ai/config");
        toast(isEn() ? "AI settings saved!" : "تم حفظ إعدادات مساعد AI بنجاح!");
        render();
      } catch (err) { toast(err.message, "bad"); }
    };

    document.getElementById("ai-test-cfg").onclick = async () => {
      const btn = document.getElementById("ai-test-cfg");
      btn.disabled = true;
      try {
        const res = await api.post("/api/teacher/ai/test", {
          apiKey: document.getElementById("ai-key-inp").value.trim(),
          model: document.getElementById("ai-model-sel").value
        });
        toast(res.message || "Connected!", "ok");
      } catch (err) { toast(err.message, "bad"); }
      finally { btn.disabled = false; }
    };

    document.getElementById("ai-gen-btn").onclick = async () => {
      const types = [];
      if (document.getElementById("ai-t-mcq").checked) types.push("mcq");
      if (document.getElementById("ai-t-tf").checked) types.push("tf");
      if (document.getElementById("ai-t-essay").checked) types.push("essay");
      if (!types.length) return toast(isEn() ? "Select at least one question type" : "اختاري نوع سؤال واحد على الأقل", "warn");

      const prompt = document.getElementById("ai-prompt").value.trim();
      const grade = document.getElementById("ai-grade")?.value || "الصف الأول الثانوي";
      const count = Number(document.getElementById("ai-count")?.value || 5);
      const difficulty = document.getElementById("ai-diff")?.value || "medium";
      const outLang = document.getElementById("ai-outlang")?.value || getLang();
      if (!prompt && !state.aiFiles.length) {
        return toast(isEn() ? "Upload a file/image or write a topic" : "ارفعي صورة/ملف أو اكتبي وصف الدرس أولاً", "warn");
      }
      state.aiBusy = true;
      renderAiAgentPage(body);
      try {
        const res = await api.post("/api/teacher/ai/generate-exam", {
          prompt,
          grade,
          count,
          types,
          difficulty,
          outLang,
          files: state.aiFiles
        });
        state.aiGenerated = res;
        state.aiGenerated._grade = grade;
        toast(isEn() ? `Generated ${(res.questions || []).length} questions!` : `تم توليد ${(res.questions || []).length} سؤال بنجاح! ✨`);
      } catch (err) {
        toast(err.message, "bad");
      } finally {
        state.aiBusy = false;
        renderAiAgentPage(body);
      }
    };

    const sendBtn = document.getElementById("ai-send-builder");
    if (sendBtn && gen) {
      sendBtn.onclick = () => {
        const total = (gen.questions || []).reduce((s, q) => s + Number(q.marks || 2), 0);
        state.editingExam = {
          id: null,
          title: gen.title || "امتحان جديد بالذكاء الاصطناعي",
          description: gen.description || "",
          grade: gen._grade || (state.settings.grades && state.settings.grades[1]) || "الصف الأول الثانوي",
          unit: gen.unit || "",
          type: "online",
          durationMinutes: Math.max(15, (gen.questions || []).length * 4),
          totalMarks: total,
          passingMarks: Math.round(total * 0.5 * 2) / 2,
          status: "draft",
          shuffleQuestions: false,
          allowReview: true,
          questions: (gen.questions || []).map(q => ({
            id: "q_" + Math.random().toString(36).slice(2, 9),
            type: q.type || "mcq",
            text: q.text || "",
            image: "",
            options: Array.isArray(q.options) ? q.options : [],
            correctIndex: Number(q.correctIndex || 0),
            modelAnswer: q.modelAnswer || "",
            marks: Number(q.marks || 2)
          }))
        };
        state.page = "builder";
        toast(isEn() ? "Loaded into Exam Builder!" : "تم تحميل الأسئلة في محرر الامتحانات — راجعيها واضغطي نشر!");
        render();
      };
    }

    document.getElementById("ai-grade-all-btn").onclick = async () => {
      const btn = document.getElementById("ai-grade-all-btn");
      btn.disabled = true;
      btn.textContent = isEn() ? "⏳ Grading all..." : "⏳ جاري التصحيح...";
      try {
        const res = await api.post("/api/teacher/ai/grade-all-pending", { lang: getLang() });
        await loadAllData();
        toast(isEn() ? `Graded ${res.gradedSubmissions} submission(s)!` : `تم تصحيح ${res.gradedSubmissions} تسليم بالذكاء الاصطناعي! 🤖`);
        render();
      } catch (err) {
        toast(err.message, "bad");
        btn.disabled = false;
      }
    };

    renderMath(body);
  }

  function addAiFiles(fileList, body) {
    const files = Array.from(fileList || []).slice(0, 5 - state.aiFiles.length);
    if (!files.length) return;
    let remaining = files.length;
    files.forEach(file => {
      if (file.size > 6 * 1024 * 1024) {
        toast((isEn() ? "File too large (max 6MB): " : "الملف كبير جداً (أقصى حجم 6MB): ") + file.name, "bad");
        remaining--;
        return;
      }
      const isText = /\.(txt|csv|md)$/i.test(file.name) || file.type.startsWith("text/");
      const reader = new FileReader();
      reader.onload = () => {
        if (isText) {
          state.aiFiles.push({ name: file.name, mimeType: "text/plain", textContent: String(reader.result || "").slice(0, 40000) });
        } else {
          state.aiFiles.push({ name: file.name, mimeType: file.type || "image/jpeg", dataUrl: String(reader.result || "") });
        }
        remaining--;
        if (remaining <= 0) renderAiAgentPage(body);
      };
      if (isText) reader.readAsText(file, "UTF-8");
      else reader.readAsDataURL(file);
    });
  }

  // ==================== STUDENTS MANAGER ====================

  function renderStudentsPage(body) {
    const q = state.studentSearch.trim().toLowerCase();
    const filtered = state.students.filter(s => {
      if (state.gradeFilter !== "الكل" && s.grade !== state.gradeFilter) return false;
      if (q && !(s.name + " " + s.studentCode + " " + (s.phone || "") + " " + s.email).toLowerCase().includes(q)) return false;
      return true;
    });

    body.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <select class="select" id="stu-grade-f" style="width:auto">
            <option value="الكل">كل الصفوف</option>
            ${(state.settings.grades || []).map(g => `<option value="${esc(g)}" ${g === state.gradeFilter ? "selected" : ""}>${esc(g)}</option>`).join("")}
          </select>
          <input class="input" id="stu-search" style="width:220px" placeholder="🔍 بحث بالاسم أو الكود..." value="${esc(state.studentSearch)}">
        </div>
        <div class="toolbar-group">
          <button class="btn btn-outline" id="btn-export-stu">📥 تصدير Excel</button>
          <button class="btn btn-gold" id="btn-add-stu">+ إضافة طالب جديد</button>
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>الكود</th>
                <th>اسم الطالب</th>
                <th>الصف والمجموعة</th>
                <th>تواصل</th>
                <th>الامتحانات</th>
                <th>المتوسط</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(s => `
                <tr>
                  <td><span class="badge badge-gold">${esc(s.studentCode)}</span></td>
                  <td><strong>${esc(s.name)}</strong><br><small style="color:var(--ink-muted)">${esc(s.email)}</small></td>
                  <td>${esc(s.grade)}<br><small style="color:var(--ink-muted)">${esc(s.group || "—")}</small></td>
                  <td style="font-size:0.82rem">
                    ${s.phone ? `📱 ${esc(s.phone)}` : "—"}
                    ${s.parentPhone ? `<br><a class="wa-link" target="_blank" href="https://wa.me/2${esc(s.parentPhone.replace(/\D/g, "").replace(/^2/, ""))}">واتساب ولي الأمر</a>` : ""}
                  </td>
                  <td><strong>${s.completedExams || 0}</strong></td>
                  <td><strong>${s.avgPercentage || 0}%</strong></td>
                  <td>${s.active ? '<span class="badge badge-ok">نشط</span>' : '<span class="badge badge-bad">موقوف</span>'}</td>
                  <td>
                    <div style="display:flex;gap:5px">
                      <button class="btn btn-outline btn-sm" data-edit-stu="${esc(s.id)}">✏️</button>
                      <button class="btn btn-danger btn-sm" data-del-stu="${esc(s.id)}">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("") || `<tr><td colspan="8" style="text-align:center;color:var(--ink-muted);padding:28px">لا يوجد طلاب مطابقون</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("stu-grade-f").onchange = e => { state.gradeFilter = e.target.value; renderStudentsPage(body); };
    const ss = document.getElementById("stu-search");
    ss.oninput = () => { state.studentSearch = ss.value; renderStudentsPage(body); const n = document.getElementById("stu-search"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    document.getElementById("btn-add-stu").onclick = () => openStudentModal(null);
    document.getElementById("btn-export-stu").onclick = () => {
      exportCsv("queen-of-math-students.csv",
        ["كود الطالب", "الاسم", "البريد", "الصف", "المجموعة", "موبايل الطالب", "موبايل ولي الأمر", "عدد الامتحانات", "المتوسط %"],
        filtered.map(s => [s.studentCode, s.name, s.email, s.grade, s.group, s.phone, s.parentPhone, s.completedExams, s.avgPercentage])
      );
      toast("تم تصدير قائمة الطلاب");
    };
    body.querySelectorAll("[data-edit-stu]").forEach(btn => {
      btn.onclick = () => openStudentModal(state.students.find(x => x.id === btn.dataset.editStu));
    });
    body.querySelectorAll("[data-del-stu]").forEach(btn => {
      btn.onclick = async () => {
        if (!confirm("هل أنتِ متأكدة من حذف حساب الطالب وكل نتائجه؟")) return;
        try {
          await api.del(`/api/teacher/students/${encodeURIComponent(btn.dataset.delStu)}`);
          await loadAllData();
          toast("تم حذف حساب الطالب");
          render();
        } catch (err) { toast(err.message, "bad"); }
      };
    });
  }

  function openStudentModal(stu) {
    const isEdit = !!stu;
    const grades = state.settings.grades || [];
    const groups = state.settings.groups || ["مجموعة عامة"];
    showModal(isEdit ? `تعديل بيانات: ${stu.name}` : "إضافة طالب جديد", `
      <form id="stu-form">
        <div class="field"><label>الاسم ثلاثي *</label><input class="input" name="name" value="${esc(stu?.name || "")}" required></div>
        ${!isEdit ? `<div class="field"><label>البريد الإلكتروني (اختياري)</label><input class="input" type="email" name="email" placeholder="سيُنشأ تلقائياً لو تُرك فارغاً"></div>` : ""}
        <div class="input-row">
          <div class="field"><label>الصف الدراسي</label><select class="select" name="grade">${grades.map(g => `<option value="${esc(g)}" ${g === stu?.grade ? "selected" : ""}>${esc(g)}</option>`).join("")}</select></div>
          <div class="field"><label>المجموعة</label><select class="select" name="group">${[...new Set([stu?.group, ...groups])].filter(Boolean).map(g => `<option value="${esc(g)}" ${g === stu?.group ? "selected" : ""}>${esc(g)}</option>`).join("")}</select></div>
        </div>
        <div class="input-row">
          <div class="field"><label>موبايل الطالب</label><input class="input" name="phone" value="${esc(stu?.phone || "")}"></div>
          <div class="field"><label>موبايل ولي الأمر</label><input class="input" name="parentPhone" value="${esc(stu?.parentPhone || "")}"></div>
        </div>
        <div class="field">
          <label>${isEdit ? "تعيين كلمة مرور جديدة (اتركيها فارغة لعدم التغيير)" : "كلمة المرور (الافتراضي: 123456)"}</label>
          <input class="input" type="password" name="password" placeholder="${isEdit ? "••••••••" : "123456"}">
        </div>
        ${isEdit ? `<div class="switch-row"><span>الحساب نشط (يمكنه الدخول والحل)</span><input type="checkbox" name="active" ${stu.active !== false ? "checked" : ""}></div>` : ""}
      </form>
    `, `
      <button class="btn btn-outline" onclick="document.getElementById('modal-root').innerHTML=''">إلغاء</button>
      <button class="btn btn-gold" id="stu-save-btn">💾 ${isEdit ? "حفظ التعديلات" : "إنشاء الحساب"}</button>
    `);

    document.getElementById("stu-save-btn").onclick = async () => {
      const form = document.getElementById("stu-form");
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      try {
        if (isEdit) {
          const payload = {
            name: data.name, grade: data.grade, group: data.group,
            phone: data.phone, parentPhone: data.parentPhone,
            active: form.querySelector('[name="active"]').checked
          };
          if (data.password && data.password.length >= 6) payload.newPassword = data.password;
          await api.patch(`/api/teacher/students/${encodeURIComponent(stu.id)}`, payload);
          toast("تم تحديث بيانات الطالب");
        } else {
          if (!data.password) data.password = "123456";
          const res = await api.post("/api/teacher/students", data);
          toast(`تم إضافة الطالب! كود الدخول: ${res.student.studentCode}`);
        }
        closeModal();
        await loadAllData();
        render();
      } catch (err) { toast(err.message, "bad"); }
    };
  }

  // ==================== ANNOUNCEMENTS ====================

  function renderAnnouncementsPage(body) {
    body.innerHTML = `
      <div class="t-grid">
        <div class="card">
          <div class="card-header"><h3 class="card-title">📢 الإعلانات الحالية</h3></div>
          ${state.announcements.map(a => `
            <div style="background:var(--gold-50);border:1px solid rgba(198,160,75,0.35);border-right:4px solid var(--gold-500);border-radius:14px;padding:14px 16px;margin-bottom:12px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                <strong>${a.pinned ? "📌 " : ""}${esc(a.title)}</strong>
                <div style="display:flex;align-items:center;gap:6px">
                  <span class="badge badge-teal">${esc(a.grade)}</span>
                  <button class="btn btn-danger btn-sm" data-del-ann="${esc(a.id)}">حذف</button>
                </div>
              </div>
              <p style="margin:0;color:var(--ink-muted);font-size:0.88rem;line-height:1.6">${esc(a.body)}</p>
              <small style="color:var(--ink-soft)">${formatDateTime(a.createdAt)}</small>
            </div>
          `).join("") || `<div class="empty-state"><p>لا توجد إعلانات حالياً</p></div>`}
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">➕ نشر إعلان جديد</h3></div>
          <form id="ann-form">
            <div class="field"><label>العنوان</label><input class="input" name="title" required placeholder="مثال: موعد المراجعة النهائية"></div>
            <div class="field"><label>موجّه إلى</label><select class="select" name="grade">${["الكل", ...(state.settings.grades || [])].map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join("")}</select></div>
            <div class="field"><label>نص الإعلان</label><textarea class="textarea" name="body" required placeholder="اكتبي تفاصيل الإعلان هنا..."></textarea></div>
            <div class="switch-row" style="margin-bottom:14px"><span>تثبيت الإعلان في الأعلى</span><input type="checkbox" name="pinned"></div>
            <button class="btn btn-gold" style="width:100%" type="submit">📤 نشر الإعلان للطلاب</button>
          </form>
        </div>
      </div>
    `;

    document.getElementById("ann-form").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api.post("/api/teacher/announcements", {
          title: fd.get("title"),
          grade: fd.get("grade"),
          body: fd.get("body"),
          pinned: e.target.querySelector('[name="pinned"]').checked
        });
        await loadAllData();
        toast("تم نشر الإعلان ويظهر الآن في موقع الطلاب");
        render();
      } catch (err) { toast(err.message, "bad"); }
    };
    body.querySelectorAll("[data-del-ann]").forEach(btn => {
      btn.onclick = async () => {
        try {
          await api.del(`/api/teacher/announcements/${encodeURIComponent(btn.dataset.delAnn)}`);
          await loadAllData();
          toast("تم حذف الإعلان");
          render();
        } catch (err) { toast(err.message, "bad"); }
      };
    });
  }

  // ==================== SETTINGS ====================

  function renderSettingsPage(body) {
    const s = state.settings;
    body.innerHTML = `
      <div class="card" style="max-width:700px">
        <div class="card-header"><h3 class="card-title">⚙️ إعدادات المنصة والصفوف</h3></div>
        <form id="set-form">
          <div class="input-row">
            <div class="field"><label>اسم المنصة</label><input class="input" name="platformName" value="${esc(s.platformName || "Queen of Math")}"></div>
            <div class="field"><label>اسم المدرس</label><input class="input" name="teacherName" value="${esc(s.teacherName || "Mrs Eman Adel")}"></div>
          </div>
          <div class="field"><label>رقم الواتساب للتواصل</label><input class="input" name="whatsapp" value="${esc(s.whatsapp || "")}"></div>
          <div class="field">
            <label>الصفوف الدراسية (صف في كل سطر)</label>
            <textarea class="textarea" name="grades">${esc((s.grades || []).join("\n"))}</textarea>
          </div>
          <div class="field">
            <label>المجموعات / المواعيد (مجموعة في كل سطر)</label>
            <textarea class="textarea" name="groups">${esc((s.groups || []).join("\n"))}</textarea>
          </div>
          <button class="btn btn-primary" type="submit">💾 حفظ الإعدادات</button>
        </form>
      </div>
    `;

    document.getElementById("set-form").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api.put("/api/teacher/settings", {
          platformName: fd.get("platformName"),
          teacherName: fd.get("teacherName"),
          whatsapp: fd.get("whatsapp"),
          grades: String(fd.get("grades")).split("\n").map(x => x.trim()).filter(Boolean),
          groups: String(fd.get("groups")).split("\n").map(x => x.trim()).filter(Boolean)
        });
        await loadAllData();
        toast("تم حفظ الإعدادات بنجاح");
        render();
      } catch (err) { toast(err.message, "bad"); }
    };
  }

  function showModal(title, bodyHtml, footerHtml, wide = false) {
    modalRoot().innerHTML = `
      <div class="modal-backdrop" id="qm-mb">
        <div class="modal ${wide ? "wide" : ""}">
          <div class="modal-header">
            <h3>${esc(title)}</h3>
            <button class="btn btn-ghost btn-icon" id="qm-mx">✕</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          <div class="modal-footer">${footerHtml || ""}</div>
        </div>
      </div>
    `;
    document.getElementById("qm-mx").onclick = closeModal;
    document.getElementById("qm-mb").onclick = (e) => { if (e.target.id === "qm-mb") closeModal(); };
  }
  function closeModal() { modalRoot().innerHTML = ""; }

  init();
})();
