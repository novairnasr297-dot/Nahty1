/**
 * Queen of Math — Student Portal (Mrs Eman Adel)
 * Inspired by Bassthalk (بسطتهالك) clean, motivating RTL dashboard experience.
 */
(function () {
  const api = QM.createClient("student");
  const { esc, toast, renderMath, formatDate, formatDateTime, formatDuration, initials, gradeBadge } = QM;
  const { t, tGrade, tGroup, isEn, toggleLang } = window.QMI18N;

  const state = {
    user: null,
    settings: { grades: ["الصف الثالث الإعدادي", "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"], groups: [] },
    page: "dashboard", // dashboard | exams | grades | leaderboard | profile
    authTab: "login",
    dashboard: null,
    exams: [],
    submissions: [],
    announcements: [],
    leaderboard: [],
    examFilter: "all",
    examSearch: "",
    // Live exam state
    activeExam: null, // { exam, submission, answers, flags, currentIdx, timerId, remainingSec, saveTimer, saveStatus }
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
        if (me.user && me.user.role === "student") {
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

  async function loadAllData() {
    const [dash, examsRes, subsRes, annRes, lbRes] = await Promise.all([
      api.get("/api/student/dashboard"),
      api.get("/api/student/exams"),
      api.get("/api/student/submissions"),
      api.get("/api/announcements"),
      api.get("/api/leaderboard?grade=" + encodeURIComponent(state.user.grade || "الكل"))
    ]);
    state.dashboard = dash;
    state.user = dash.student || state.user;
    state.exams = examsRes.exams || [];
    state.submissions = subsRes.submissions || [];
    state.announcements = annRes.announcements || [];
    state.leaderboard = lbRes.leaderboard || [];
  }

  // ==================== AUTH SCREEN ====================

  function renderAuth() {
    const isLogin = state.authTab === "login";
    const grades = state.settings.grades || ["الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"];
    const groups = state.settings.groups || ["مجموعة عامة", "أونلاين فقط"];
    const teacherUrl = (window.QM_CONFIG && window.QM_CONFIG.TEACHER_PORTAL_URL) || "http://localhost:8081";

    app().innerHTML = `
      <div class="auth-screen">
        <div class="auth-hero math-pattern">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <span style="font-family:var(--font-en);color:var(--gold-300);font-weight:800;letter-spacing:0.06em">QUEEN OF MATH</span>
            <div style="display:flex;align-items:center;gap:8px">
              <button type="button" class="hero-chip lang-btn" id="auth-lang-btn" style="cursor:pointer">🌐 ${t("switch_lang")}</button>
              <a href="${esc(teacherUrl)}" target="_blank" class="hero-chip" style="text-decoration:none">👩‍🏫 ${t("teacher_portal_link")}</a>
            </div>
          </div>
          <div class="auth-hero-center">
            <img src="logo.png" alt="Queen of Math - Miss Eman Adel" class="auth-logo-big">
            <h1>${t("stu_hero_title")}</h1>
            <p>${t("stu_hero_desc")}</p>
            <div class="auth-features">
              <div class="auth-feat"><strong>⚡</strong>${t("stu_feat_1")}</div>
              <div class="auth-feat"><strong>📈</strong>${t("stu_feat_2")}</div>
              <div class="auth-feat"><strong>👑</strong>${t("stu_feat_3")}</div>
            </div>
          </div>
          <div dir="ltr" style="font-size:0.8rem;color:rgba(255,255,255,0.65);text-align:center">
            © 2026 Queen of Math — Miss Eman Adel
          </div>
        </div>

        <div class="auth-panel">
          <div class="auth-card">
            <div style="text-align:center;margin-bottom:18px">
              <h2 style="margin:0 0 4px;font-size:1.35rem;font-weight:900">${isLogin ? t("welcome_champ") : t("create_stu_acc")}</h2>
              <p style="margin:0;color:var(--ink-muted);font-size:0.88rem">${isLogin ? t("login_sub") : t("reg_sub")}</p>
            </div>

            <div class="auth-tabs">
              <button class="auth-tab ${isLogin ? "active" : ""}" data-auth-tab="login">${t("tab_login")}</button>
              <button class="auth-tab ${!isLogin ? "active" : ""}" data-auth-tab="register">${t("tab_register")}</button>
            </div>

            <div id="auth-error" style="display:none;background:var(--bad-bg);color:var(--bad);padding:10px 14px;border-radius:10px;font-size:0.86rem;font-weight:700;margin-bottom:14px"></div>

            ${isLogin ? `
              <form id="login-form">
                <div class="field">
                  <label>${t("login_id_lbl")}</label>
                  <input class="input" name="identifier" id="login-id" placeholder="${t("login_id_ph")}" required>
                </div>
                <div class="field">
                  <label>${t("password")}</label>
                  <input class="input" type="password" name="password" id="login-pw" placeholder="••••••••" required>
                </div>
                <button class="btn btn-primary btn-lg" style="width:100%;margin-top:6px" type="submit">${t("enter_platform")}</button>
              </form>
              <div class="demo-box">
                <strong>${t("demo_account")}</strong><br>
                ${t("stu_code")}: <code>QM-1001</code> &nbsp;|&nbsp; ${t("password")}: <code>123456</code>
                <div style="margin-top:8px">
                  <button type="button" class="btn btn-gold btn-sm" id="fill-demo-stu">${t("autofill_demo")}</button>
                </div>
              </div>
            ` : `
              <form id="register-form">
                <div class="field">
                  <label>${t("full_name")}</label>
                  <input class="input" name="name" placeholder="${isEn() ? "e.g. Omar Ahmed Mahmoud" : "مثال: عمر أحمد محمود"}" required>
                </div>
                <div class="input-row">
                  <div class="field">
                    <label>${t("grade_level")}</label>
                    <select class="select" name="grade">${grades.map(g => `<option value="${esc(g)}">${esc(tGrade(g))}</option>`).join("")}</select>
                  </div>
                  <div class="field">
                    <label>${t("group_lbl")}</label>
                    <select class="select" name="group">${groups.map(g => `<option value="${esc(g)}">${esc(tGroup(g))}</option>`).join("")}</select>
                  </div>
                </div>
                <div class="field">
                  <label>${t("email_lbl")}</label>
                  <input class="input" type="email" name="email" placeholder="example@gmail.com" required>
                </div>
                <div class="input-row">
                  <div class="field">
                    <label>${t("stu_phone")}</label>
                    <input class="input" name="phone" placeholder="010xxxxxxxx">
                  </div>
                  <div class="field">
                    <label>${t("parent_phone")}</label>
                    <input class="input" name="parentPhone" placeholder="012xxxxxxxx">
                  </div>
                </div>
                <div class="field">
                  <label>${t("password")}</label>
                  <input class="input" type="password" name="password" minlength="6" placeholder="${isEn() ? "At least 6 characters" : "6 أحرف على الأقل"}" required>
                </div>
                <button class="btn btn-gold btn-lg" style="width:100%;margin-top:4px" type="submit">${t("create_and_enter")}</button>
              </form>
            `}
          </div>
        </div>
      </div>
    `;

    document.getElementById("auth-lang-btn").onclick = () => { toggleLang(); renderAuth(); };
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.onclick = () => { state.authTab = btn.dataset.authTab; renderAuth(); };
    });

    const showErr = (msg) => {
      const box = document.getElementById("auth-error");
      box.textContent = msg;
      box.style.display = "block";
    };

    const fillBtn = document.getElementById("fill-demo-stu");
    if (fillBtn) {
      fillBtn.onclick = () => {
        document.getElementById("login-id").value = "QM-1001";
        document.getElementById("login-pw").value = "123456";
      };
    }

    const loginForm = document.getElementById("login-form");
    if (loginForm) {
      loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(loginForm);
        const btn = loginForm.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
          const res = await api.post("/api/auth/login", {
            identifier: fd.get("identifier"),
            password: fd.get("password"),
            role: "student"
          });
          api.setAuth(res.token, res.user);
          state.user = res.user;
          await loadAllData();
          toast("أهلاً بك يا " + state.user.name.split(" ")[0] + "! 👑");
          render();
        } catch (err) {
          showErr(err.message);
          btn.disabled = false;
        }
      };
    }

    const regForm = document.getElementById("register-form");
    if (regForm) {
      regForm.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(regForm);
        const btn = regForm.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
          const res = await api.post("/api/auth/register", Object.fromEntries(fd.entries()));
          api.setAuth(res.token, res.user);
          state.user = res.user;
          await loadAllData();
          toast("تم إنشاء حسابك بنجاح! كودك: " + state.user.studentCode);
          render();
        } catch (err) {
          showErr(err.message);
          btn.disabled = false;
        }
      };
    }
  }

  // ==================== MAIN SHELL ====================

  function render() {
    if (state.activeExam) {
      renderExamEngine();
      return;
    }
    const u = state.user;
    const pendingToSolve = state.exams.filter(e => e.type === "online" && e.status === "published" && (!e.mySubmission || e.mySubmission.status === "in_progress")).length;

    const navItems = [
      { id: "dashboard", icon: "🏠", label: t("s_nav_dashboard") },
      { id: "exams", icon: "📝", label: t("s_nav_exams"), badge: pendingToSolve || "" },
      { id: "grades", icon: "📊", label: t("s_nav_grades") },
      { id: "leaderboard", icon: "🏆", label: t("s_nav_leaderboard") },
      { id: "profile", icon: "👤", label: t("s_nav_profile") }
    ];

    const pageTitles = {
      dashboard: t("s_title_dashboard"),
      exams: t("s_title_exams"),
      grades: t("s_title_grades"),
      leaderboard: t("s_title_leaderboard"),
      profile: t("s_title_profile")
    };

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";

    app().innerHTML = `
      <div class="app-shell">
        <div class="sidebar-overlay ${state.sidebarOpen ? "open" : ""}" id="sb-overlay"></div>
        <aside class="sidebar ${state.sidebarOpen ? "open" : ""}">
          <div class="brand-box">
            <img src="logo.png" alt="Queen of Math" class="brand-logo">
            <div class="brand-text">
              <strong>QUEEN OF MATH</strong>
              <span>${t("brand_sub_student")}</span>
            </div>
          </div>

          <nav class="nav-list">
            ${navItems.map(n => `
              <button class="nav-item ${state.page === n.id ? "active" : ""}" data-nav="${n.id}">
                <span class="nav-icon">${n.icon}</span>
                <span>${n.label}</span>
                ${n.badge ? `<span class="nav-badge">${n.badge}</span>` : ""}
              </button>
            `).join("")}
          </nav>

          <div class="sidebar-footer">
            <div class="user-chip">
              <div class="avatar">${esc(initials(u.name))}</div>
              <div class="user-chip-info">
                <strong>${esc(u.name)}</strong>
                <span>${esc(u.studentCode)} • ${esc(tGrade(u.grade))}</span>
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
              <button class="btn btn-outline btn-icon menu-btn" id="menu-toggle" aria-label="القائمة">☰</button>
              <h1 class="topbar-title">${pageTitles[state.page] || ""}</h1>
            </div>
            <div class="topbar-left">
              <button class="btn btn-outline btn-sm lang-btn" id="lang-btn" title="Language">🌐 ${t("switch_lang")}</button>
              <button class="btn btn-outline btn-sm" id="refresh-btn" title="${t("refresh")}">🔄 ${t("refresh")}</button>
              <button class="btn btn-outline btn-icon" id="theme-btn" title="${isDark ? t("light_mode") : t("dark_mode")}">${isDark ? "☀️" : "🌙"}</button>
            </div>
          </header>

          <main class="page-content" id="page-body"></main>
        </div>
      </div>
    `;

    const body = document.getElementById("page-body");
    if (state.page === "dashboard") renderDashboard(body);
    else if (state.page === "exams") renderExamsPage(body);
    else if (state.page === "grades") renderGradesPage(body);
    else if (state.page === "leaderboard") renderLeaderboardPage(body);
    else if (state.page === "profile") renderProfilePage(body);

    bindShellEvents();
    renderMath(body);
  }

  function bindShellEvents() {
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.onclick = () => {
        state.page = btn.dataset.nav;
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
      try {
        await loadAllData();
        toast(t("updated_ok"));
        render();
      } catch (e) { toast(e.message, "bad"); }
    };
    document.getElementById("logout-btn").onclick = async () => {
      try { await api.post("/api/auth/logout"); } catch {}
      api.clearAuth();
      state.user = null;
      renderAuth();
    };
  }

  // ==================== DASHBOARD (BASSTHALK-STYLE) ====================

  function renderDashboard(body) {
    const u = state.user;
    const d = state.dashboard || { stats: {}, progressTrend: [], topStudents: [] };
    const st = d.stats || {};
    const firstName = (u.name || "").split(" ")[0];
    const nextExam = state.exams.find(e => e.type === "online" && e.status === "published" && (!e.mySubmission || e.mySubmission.status === "in_progress"));
    const tier = st.avgPercentage >= 90 ? (isEn() ? "Queen of Math Star 👑" : "نجم Queen of Math 👑")
      : st.avgPercentage >= 75 ? (isEn() ? "Top Performer 💪" : "متفوق ومستمر 💪")
      : st.avgPercentage >= 50 ? (isEn() ? "Rising Fast 🚀" : "في طريقك للتفوق 🚀")
      : (isEn() ? "Ready to Shine ✨" : "يلا نبدأ رحلة النجاح ✨");

    body.innerHTML = `
      <section class="hero-banner math-pattern">
        <div class="hero-info">
          <div class="hero-chips">
            <span class="hero-chip">🎓 ${esc(tGrade(u.grade))}</span>
            <span class="hero-chip">🆔 ${esc(u.studentCode)}</span>
            <span class="hero-chip">${tier}</span>
          </div>
          <h2>${t("s_hero_greet", { name: `<span>${esc(firstName)}</span>` })}</h2>
          <p>${nextExam
            ? t("s_hero_next", { title: esc(nextExam.title) })
            : t("s_hero_done")}</p>
          <div class="hero-actions">
            ${nextExam ? `<button class="btn btn-gold" data-start-exam="${esc(nextExam.id)}">${nextExam.mySubmission ? t("resume_exam") : t("start_exam_now")}</button>` : ""}
            <button class="btn btn-outline" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.3)" data-go="grades">${t("view_my_grades")}</button>
          </div>
        </div>
        <div class="hero-visual">
          <img src="logo.png" alt="Queen of Math" class="hero-logo">
          <div class="hero-rank-pill">${t("your_rank")} ${st.rank ? `#${st.rank} / ${st.totalInGrade}` : "—"}</div>
        </div>
      </section>

      <div class="kpi-grid">
        <div class="kpi-card teal">
          <div>
            <div class="kpi-label">${t("completed_exams")}</div>
            <div class="kpi-value">${st.completedExams || 0}</div>
            <div class="kpi-sub">${st.pendingExams ? t("pending_count", { n: st.pendingExams }) : t("of_exams", { n: st.availableExams || 0 })}</div>
          </div>
          <div class="kpi-icon">📝</div>
        </div>
        <div class="kpi-card gold">
          <div>
            <div class="kpi-label">${t("avg_score")}</div>
            <div class="kpi-value">${st.avgPercentage || 0}%</div>
            <div class="kpi-sub">${t("pass_rate")} ${st.passRate || 0}%</div>
          </div>
          <div class="kpi-icon">📈</div>
        </div>
        <div class="kpi-card ok">
          <div>
            <div class="kpi-label">${t("best_score")}</div>
            <div class="kpi-value">${st.bestPercentage || 0}%</div>
            <div class="kpi-sub">${st.totalEarned || 0} / ${st.totalPossible || 0} ${t("marks")}</div>
          </div>
          <div class="kpi-icon">🎯</div>
        </div>
        <div class="kpi-card warn">
          <div>
            <div class="kpi-label">${t("excellence_pts")}</div>
            <div class="kpi-value">${st.points || 0}</div>
            <div class="kpi-sub">${t("rank_sub", { r: st.rank || "—" })}</div>
          </div>
          <div class="kpi-icon">👑</div>
        </div>
      </div>

      <div class="dash-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${t("progress_curve")}</h3>
              <p class="card-subtitle">${t("progress_sub")}</p>
            </div>
            <span class="badge badge-gold">${(d.progressTrend || []).length} ${t("exams_word")}</span>
          </div>
          <div id="stu-line-chart"></div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;justify-content:space-between">
          <div class="card-header" style="margin-bottom:8px">
            <div>
              <h3 class="card-title">${t("mastery_rate")}</h3>
              <p class="card-subtitle">${t("mastery_sub")}</p>
            </div>
          </div>
          <div id="stu-donut-chart"></div>
          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line);display:flex;justify-content:space-around;text-align:center;font-size:0.84rem">
            <div><strong style="display:block;font-size:1.1rem;color:var(--ok)">${st.passedExams || 0}</strong><span style="color:var(--ink-muted)">${t("passed_lbl")}</span></div>
            <div><strong style="display:block;font-size:1.1rem;color:var(--warn)">${st.pendingExams || 0}</strong><span style="color:var(--ink-muted)">${t("pending_lbl")}</span></div>
            <div><strong style="display:block;font-size:1.1rem;color:var(--teal-700)">${st.totalEarned || 0}</strong><span style="color:var(--ink-muted)">${t("total_marks_lbl")}</span></div>
          </div>
        </div>
      </div>

      <div class="dash-grid-eq">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${t("announcements_title")}</h3>
              <p class="card-subtitle">${t("announcements_sub")}</p>
            </div>
          </div>
          ${state.announcements.length ? state.announcements.slice(0, 3).map(a => `
            <div class="announce-item">
              <h4>${a.pinned ? "📌" : "🔔"} ${esc(a.title)} <span style="font-size:0.75rem;color:var(--ink-soft);font-weight:600;margin-inline-start:auto">${formatDate(a.createdAt)}</span></h4>
              <p>${esc(a.body)}</p>
            </div>
          `).join("") : `<div class="empty-state"><p>${isEn() ? "No announcements yet" : "لا توجد إعلانات حالياً"}</p></div>`}
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${t("top_students")}</h3>
            <button class="btn btn-ghost btn-sm" data-go="leaderboard">${t("view_all")} ${isEn() ? "→" : "←"}</button>
          </div>
          ${(d.topStudents || []).length ? d.topStudents.map(s => `
            <div class="lb-row ${s.studentId === u.id ? "me" : ""}">
              <div class="lb-rank r${s.rank}">${s.rank <= 3 ? ["🥇","🥈","🥉"][s.rank-1] : s.rank}</div>
              <div class="lb-info">
                <strong>${esc(s.name)} ${s.studentId === u.id ? `<span class="badge badge-gold">${t("you")}</span>` : ""}</strong>
                <span>${s.examsCount} ${t("exams_word")} • ${s.points} ${t("points_word")}</span>
              </div>
              <div class="lb-score">${s.avgPercentage}%</div>
            </div>
          `).join("") : `<p style="color:var(--ink-muted)">—</p>`}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${t("recent_exams_title")}</h3>
            <p class="card-subtitle">${esc(tGrade(u.grade))}</p>
          </div>
          <button class="btn btn-outline btn-sm" data-go="exams">${t("all_exams")} ${isEn() ? "→" : "←"}</button>
        </div>
        <div class="exam-grid">
          ${state.exams.slice(0, 6).map(examCardHtml).join("") || `<div class="empty-state"><div class="emoji">📚</div><h4>${isEn() ? "No published exams yet" : "لا توجد امتحانات منشورة حالياً"}</h4></div>`}
        </div>
      </div>
    `;

    QMCharts.lineChart(
      document.getElementById("stu-line-chart"),
      (d.progressTrend || []).map(p => ({ label: p.examTitle, value: p.percentage, sub: `${p.score}/${p.maxScore}` }))
    );
    QMCharts.donut(
      document.getElementById("stu-donut-chart"),
      st.avgPercentage || 0,
      t("avg_score"),
      st.avgPercentage >= 85 ? (isEn() ? "Excellent! Keep it up 🌟" : "مستوى ممتاز، كمل كده! 🌟") : st.avgPercentage >= 50 ? (isEn() ? "Keep practicing 💪" : "استمر في المذاكرة والحل 💪") : (isEn() ? "Start your first quiz!" : "ابدأ بحل أول كويز!")
    );
    bindActionButtons(body);
  }

  function examCardHtml(e) {
    const sub = e.mySubmission;
    const isOffline = e.type === "offline";
    const status = sub ? sub.status : "new";
    const cardCls = status === "graded" ? "done" : status === "pending_review" ? "pending" : isOffline ? "offline" : "";

    let badge = `<span class="badge badge-teal">${t("online")}</span>`;
    if (isOffline) badge = `<span class="badge badge-gold">📄 ${t("offline")}</span>`;
    else if (status === "graded") badge = `<span class="badge badge-ok">${t("solved_badge")}</span>`;
    else if (status === "pending_review") badge = `<span class="badge badge-warn">⏳ ${t("pending_review")}</span>`;
    else if (status === "in_progress") badge = `<span class="badge badge-info">▶ ${t("in_progress")}</span>`;
    else if (e.status === "closed") badge = `<span class="badge badge-bad">${t("closed")}</span>`;

    let scoreStrip = "";
    if (sub && status === "graded") {
      scoreStrip = `<div class="exam-score-strip ${sub.passed ? "" : "fail"}">
        <span>${isEn() ? "Score:" : "درجتك:"} ${sub.totalScore} / ${sub.maxScore}</span>
        <span>${sub.percentage}% ${sub.passed ? "✅" : ""}</span>
      </div>`;
    } else if (sub && status === "pending_review") {
      scoreStrip = `<div class="exam-score-strip pending"><span>${isEn() ? "Submitted" : "تم التسليم بنجاح"}</span><span>${isEn() ? "Essay under review ✍️" : "في انتظار تصحيح المقالي ✍️"}</span></div>`;
    }

    let actionBtn = "";
    if (sub && (status === "graded" || status === "pending_review")) {
      actionBtn = `<button class="btn btn-outline" data-review-sub="${esc(sub.id)}">${t("view_result_details")}</button>`;
    } else if (isOffline) {
      actionBtn = `<button class="btn btn-outline" disabled>${t("graded_by_teacher")}</button>`;
    } else if (e.status === "closed") {
      actionBtn = `<button class="btn btn-outline" disabled>${t("exam_closed")}</button>`;
    } else {
      actionBtn = `<button class="btn btn-primary" data-start-exam="${esc(e.id)}">${status === "in_progress" ? t("resume_exam") : t("start_exam_now")}</button>`;
    }

    return `
      <article class="exam-card ${cardCls}">
        <div class="exam-card-top">
          ${badge}
          <span class="badge badge-gold">${esc(e.unit || tGrade(e.grade))}</span>
        </div>
        <h3>${esc(e.title)}</h3>
        ${e.description ? `<p class="exam-card-desc">${esc(e.description)}</p>` : ""}
        <div class="exam-meta">
          ${isOffline ? `<span>📄 ${t("offline")}</span>` : `<span>⏱ ${e.durationMinutes} ${t("minutes")}</span><span>❓ ${e.questionCount} ${t("questions")}</span>`}
          <span>⭐ ${e.totalMarks} ${t("marks")}</span>
        </div>
        ${scoreStrip}
        ${sub && sub.teacherFeedback ? `<div style="font-size:0.82rem;color:var(--ink-muted);background:var(--gold-50);padding:8px 11px;border-radius:9px;border-inline-start:3px solid var(--gold-500)"><strong>${t("miss_eman_note")}</strong> ${esc(sub.teacherFeedback)}</div>` : ""}
        <div class="exam-card-footer">${actionBtn}</div>
      </article>
    `;
  }

  // ==================== EXAMS PAGE ====================

  function renderExamsPage(body) {
    const q = state.examSearch.trim().toLowerCase();
    const filtered = state.exams.filter((e) => {
      if (q && !(e.title + " " + e.unit + " " + e.description).toLowerCase().includes(q)) return false;
      const st = e.mySubmission ? e.mySubmission.status : "new";
      if (state.examFilter === "available") return e.type === "online" && e.status === "published" && (st === "new" || st === "in_progress");
      if (state.examFilter === "done") return st === "graded";
      if (state.examFilter === "pending") return st === "pending_review";
      if (state.examFilter === "offline") return e.type === "offline";
      return true;
    });

    body.innerHTML = `
      <div class="card" style="margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">
        <div class="tabs">
          ${[
            ["all", t("all")],
            ["available", t("filter_available")],
            ["done", t("filter_done")],
            ["pending", t("filter_pending")],
            ["offline", t("filter_offline")]
          ].map(([id, lbl]) => `<button class="tab-btn ${state.examFilter === id ? "active" : ""}" data-efilter="${id}">${lbl}</button>`).join("")}
        </div>
        <input class="input" id="exam-search" style="max-width:260px" placeholder="${t("search_exam_ph")}" value="${esc(state.examSearch)}">
      </div>
      <div class="exam-grid">
        ${filtered.length ? filtered.map(examCardHtml).join("") : `<div class="card empty-state" style="grid-column:1/-1"><div class="emoji">🔍</div><h4>لا توجد امتحانات مطابقة</h4><p>جرّب تغيير الفلتر أو البحث</p></div>`}
      </div>
    `;

    body.querySelectorAll("[data-efilter]").forEach(btn => {
      btn.onclick = () => { state.examFilter = btn.dataset.efilter; renderExamsPage(body); };
    });
    const si = document.getElementById("exam-search");
    si.oninput = () => { state.examSearch = si.value; renderExamsPage(body); const n = document.getElementById("exam-search"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    bindActionButtons(body);
  }

  // ==================== GRADES PAGE ====================

  function renderGradesPage(body) {
    const subs = state.submissions;
    const graded = subs.filter(s => s.status === "graded");
    const avg = graded.length ? (graded.reduce((a, s) => a + Number(s.percentage || 0), 0) / graded.length).toFixed(1) : 0;

    body.innerHTML = `
      <div class="card" style="margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">
        <div>
          <h2 style="margin:0;font-size:1.2rem;font-weight:900">${t("grade_sheet_title")} ${esc(state.user.name)}</h2>
          <p style="margin:4px 0 0;color:var(--ink-muted);font-size:0.88rem">${t("stu_code")}: <strong>${esc(state.user.studentCode)}</strong> &nbsp;•&nbsp; ${esc(tGrade(state.user.grade))} &nbsp;•&nbsp; ${t("avg_score")}: <strong>${avg}%</strong></p>
        </div>
        <button class="btn btn-gold no-print" onclick="window.print()">${t("print_report")}</button>
      </div>

      <div class="card">
        ${subs.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${isEn() ? "Exam" : "الامتحان"}</th>
                  <th>${isEn() ? "Type" : "النوع"}</th>
                  <th>${isEn() ? "Date" : "التاريخ"}</th>
                  <th>${isEn() ? "Score" : "الدرجة"}</th>
                  <th>${isEn() ? "Percentage" : "النسبة"}</th>
                  <th>${isEn() ? "Grade" : "التقدير"}</th>
                  <th>${t("miss_eman_note")}</th>
                  <th class="no-print">${isEn() ? "Action" : "الإجراء"}</th>
                </tr>
              </thead>
              <tbody>
                ${subs.map(s => {
                  const g = gradeBadge(s.percentage);
                  return `
                    <tr>
                      <td><strong>${esc(s.examTitle)}</strong><br><small style="color:var(--ink-muted)">${esc(s.examUnit || "")}</small></td>
                      <td>${s.isOffline ? '<span class="badge badge-gold">ورقي</span>' : '<span class="badge badge-teal">أونلاين</span>'}</td>
                      <td>${formatDate(s.submittedAt)}</td>
                      <td>${s.status === "pending_review" ? "—" : `<strong>${s.totalScore}</strong> / ${s.maxScore}`}</td>
                      <td style="min-width:120px">
                        ${s.status === "pending_review" ? `<span class="badge badge-warn">قيد التصحيح</span>` : `
                          <div style="display:flex;align-items:center;gap:8px">
                            <div class="progress" style="height:7px"><span style="width:${s.percentage}%"></span></div>
                            <strong style="font-size:0.82rem">${s.percentage}%</strong>
                          </div>
                        `}
                      </td>
                      <td>${s.status === "pending_review" ? `<span class="badge badge-warn">⏳</span>` : `<span class="badge ${g.cls}">${g.label}</span>`}</td>
                      <td style="max-width:220px;font-size:0.83rem;color:var(--ink-muted)">${esc(s.teacherFeedback || "—")}</td>
                      <td class="no-print">
                        <button class="btn btn-outline btn-sm" data-review-sub="${esc(s.id)}">التفاصيل</button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty-state"><div class="emoji">📋</div><h4>لا توجد درجات مرصودة بعد</h4><p>ابدأ بحل أول امتحان لتظهر نتائجك هنا فوراً</p></div>`}
      </div>
    `;
    bindActionButtons(body);
  }

  // ==================== LEADERBOARD PAGE ====================

  function renderLeaderboardPage(body) {
    const lb = state.leaderboard;
    const top3 = lb.slice(0, 3);
    const orderedPodium = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;

    body.innerHTML = `
      <div class="card" style="margin-bottom:20px;text-align:center;background:linear-gradient(135deg,var(--gold-50),var(--surface))">
        <h2 style="margin:0 0 4px;font-weight:900">🏆 ${isEn() ? "Honor Roll —" : "لوحة شرف"} ${esc(tGrade(state.user.grade))}</h2>
        <p style="margin:0;color:var(--ink-muted);font-size:0.9rem">${isEn() ? "Ranked by average score, completed exams, and points" : "الترتيب مبني على متوسط الدرجات ثم عدد الامتحانات المنجزة ونقاط التميز"}</p>
      </div>

      ${top3.length ? `
        <div class="podium">
          ${orderedPodium.map(s => {
            const isFirst = s.rank === 1;
            const medal = s.rank === 1 ? "👑" : s.rank === 2 ? "🥈" : "🥉";
            return `
              <div class="podium-card ${isFirst ? "first" : ""}">
                <div class="podium-crown">${medal}</div>
                <div class="podium-avatar">${esc(initials(s.name))}</div>
                <h3 style="margin:0 0 4px;font-size:1.05rem">${esc(s.name)}</h3>
                <div style="font-size:0.8rem;color:var(--ink-muted);margin-bottom:10px">${esc(s.studentCode)}</div>
                <div style="font-size:1.55rem;font-weight:900;color:var(--teal-800)">${s.avgPercentage}%</div>
                <div style="font-size:0.8rem;color:var(--gold-700);font-weight:700">${s.points} نقطة • ${s.examsCount} امتحان</div>
              </div>
            `;
          }).join("")}
        </div>
      ` : ""}

      <div class="card">
        <div class="card-header"><h3 class="card-title">${t("full_ranking")}</h3></div>
        ${lb.map(s => `
          <div class="lb-row ${s.studentId === state.user.id ? "me" : ""}">
            <div class="lb-rank r${s.rank}">${s.rank}</div>
            <div class="lb-info">
              <strong>${esc(s.name)} ${s.studentId === state.user.id ? `<span class="badge badge-gold">${t("you")}</span>` : ""}</strong>
              <span>${esc(s.studentCode)} • ${s.examsCount} ${t("exams_word")} • ${s.points} ${t("points_word")}</span>
            </div>
            <div class="lb-score">${s.avgPercentage}%</div>
          </div>
        `).join("") || `<div class="empty-state"><p>—</p></div>`}
      </div>
    `;
  }

  // ==================== PROFILE PAGE ====================

  function renderProfilePage(body) {
    const u = state.user;
    const groups = state.settings.groups || ["مجموعة عامة", "أونلاين فقط"];
    body.innerHTML = `
      <div class="dash-grid-eq">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${t("personal_info")}</h3>
            <span class="badge badge-gold" style="cursor:pointer" id="copy-code">🆔 ${esc(u.studentCode)}</span>
          </div>
          <form id="profile-form">
            <div class="field"><label>${t("full_name")}</label><input class="input" name="name" value="${esc(u.name)}" required></div>
            <div class="input-row">
              <div class="field"><label>${t("email_lbl")}</label><input class="input" value="${esc(u.email)}" disabled></div>
              <div class="field"><label>${t("grade_level")}</label><input class="input" value="${esc(tGrade(u.grade))}" disabled></div>
            </div>
            <div class="input-row">
              <div class="field"><label>${t("stu_phone")}</label><input class="input" name="phone" value="${esc(u.phone || "")}"></div>
              <div class="field"><label>${t("parent_phone")}</label><input class="input" name="parentPhone" value="${esc(u.parentPhone || "")}"></div>
            </div>
            <div class="field">
              <label>${t("group_lbl")}</label>
              <select class="select" name="group">
                ${[...new Set([u.group, ...groups])].filter(Boolean).map(g => `<option value="${esc(g)}" ${g === u.group ? "selected" : ""}>${esc(tGroup(g))}</option>`).join("")}
              </select>
            </div>
            <button class="btn btn-primary" type="submit">${t("save_changes")}</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">${t("change_pw")}</h3></div>
          <form id="pw-form">
            <div class="field"><label>${t("current_pw")}</label><input class="input" type="password" name="currentPassword" required></div>
            <div class="field"><label>${t("new_pw")}</label><input class="input" type="password" name="newPassword" minlength="6" required></div>
            <button class="btn btn-gold" type="submit" style="width:100%">${t("update_pw")}</button>
          </form>
        </div>
      </div>
    `;

    document.getElementById("copy-code").onclick = () => {
      navigator.clipboard?.writeText(u.studentCode);
      toast("تم نسخ كود الطالب: " + u.studentCode);
    };
    document.getElementById("profile-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await api.patch("/api/auth/profile", Object.fromEntries(new FormData(e.target).entries()));
        state.user = res.user;
        toast("تم تحديث بياناتك بنجاح");
        render();
      } catch (err) { toast(err.message, "bad"); }
    };
    document.getElementById("pw-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api.post("/api/auth/change-password", Object.fromEntries(new FormData(e.target).entries()));
        e.target.reset();
        toast("تم تغيير كلمة المرور بنجاح");
      } catch (err) { toast(err.message, "bad"); }
    };
  }

  // ==================== LIVE EXAM ENGINE ====================

  async function startExam(examId) {
    try {
      const payload = await api.post(`/api/student/exams/${encodeURIComponent(examId)}/start`);
      const startedMs = new Date(payload.submission.startedAt).getTime() || Date.now();
      const totalSec = (payload.exam.durationMinutes || 30) * 60;
      const elapsedSec = Math.floor((Date.now() - startedMs) / 1000);
      const remainingSec = Math.max(30, totalSec - elapsedSec);

      state.activeExam = {
        exam: payload.exam,
        submission: payload.submission,
        answers: payload.submission.answers || {},
        flags: {},
        currentIdx: 0,
        remainingSec,
        startedAtMs: startedMs,
        saveStatus: "تم الحفظ ✓",
        timerId: null,
        saveTimer: null
      };

      state.activeExam.timerId = setInterval(() => {
        if (!state.activeExam) return;
        state.activeExam.remainingSec--;
        const tEl = document.getElementById("live-timer");
        if (tEl) {
          tEl.textContent = "⏱ " + formatDuration(state.activeExam.remainingSec);
          tEl.className = "exam-timer " + (state.activeExam.remainingSec <= 60 ? "danger" : state.activeExam.remainingSec <= 300 ? "warn" : "");
        }
        if (state.activeExam.remainingSec <= 0) {
          clearInterval(state.activeExam.timerId);
          toast("انتهى وقت الامتحان! جاري التسليم التلقائي...", "warn");
          submitActiveExam();
        }
      }, 1000);

      render();
    } catch (err) {
      toast(err.message, "bad");
    }
  }

  function scheduleAutosave() {
    if (!state.activeExam) return;
    state.activeExam.saveStatus = "جاري الحفظ...";
    const sEl = document.getElementById("save-pill");
    if (sEl) sEl.textContent = state.activeExam.saveStatus;
    clearTimeout(state.activeExam.saveTimer);
    state.activeExam.saveTimer = setTimeout(async () => {
      if (!state.activeExam) return;
      try {
        const spent = Math.floor((Date.now() - state.activeExam.startedAtMs) / 1000);
        await api.patch(`/api/student/submissions/${encodeURIComponent(state.activeExam.submission.id)}/save`, {
          answers: state.activeExam.answers,
          timeSpentSeconds: spent
        });
        if (state.activeExam) {
          state.activeExam.saveStatus = "تم الحفظ تلقائياً ✓";
          const el = document.getElementById("save-pill");
          if (el) el.textContent = state.activeExam.saveStatus;
        }
      } catch {}
    }, 350);
  }

  function renderExamEngine() {
    const ae = state.activeExam;
    const qs = ae.exam.questions;
    const q = qs[ae.currentIdx];
    const ans = ae.answers[q.id] || {};
    const letters = ["أ", "ب", "ج", "د", "هـ", "و"];
    const answeredCount = qs.filter(item => {
      const a = ae.answers[item.id];
      if (!a) return false;
      return item.type === "essay" ? (a.text && a.text.trim().length > 0) : (a.optionIndex !== undefined && a.optionIndex !== null);
    }).length;
    const isFlagged = !!ae.flags[q.id];

    app().innerHTML = `
      <div class="exam-shell">
        <header class="exam-topbar">
          <div class="exam-title-wrap">
            <strong>${esc(ae.exam.title)}</strong>
            <span>${esc(ae.exam.unit || "")} • ${ae.exam.totalMarks} درجة</span>
          </div>
          <div class="exam-timer ${ae.remainingSec <= 60 ? "danger" : ae.remainingSec <= 300 ? "warn" : ""}" id="live-timer">⏱ ${formatDuration(ae.remainingSec)}</div>
          <div style="display:flex;align-items:center;gap:12px">
            <span class="save-pill" id="save-pill">${esc(ae.saveStatus)}</span>
            <button class="btn btn-gold btn-sm" id="submit-exam-top">${t("submit_exam")}</button>
          </div>
        </header>

        <div class="exam-body">
          <div class="question-stage" id="q-stage">
            <div class="q-header">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <span class="badge badge-teal">${isEn() ? `Question ${ae.currentIdx + 1} of ${qs.length}` : `السؤال ${ae.currentIdx + 1} من ${qs.length}`}</span>
                <span class="badge badge-gold">${q.marks} ${t("marks")}</span>
                <span class="badge badge-info">${q.type === "mcq" ? t("mcq") : q.type === "tf" ? t("tf") : t("essay")}</span>
              </div>
              <button class="btn btn-sm ${isFlagged ? "btn-gold" : "btn-outline"}" id="flag-btn">${isFlagged ? t("flagged") : t("flag_for_review")}</button>
            </div>

            <div class="q-text">${esc(q.text).replace(/\n/g, "<br>")}</div>
            ${q.image ? `<img src="${esc(api.assetUrl(q.image))}" class="q-img" alt="صورة السؤال">` : ""}

            ${q.type === "essay" ? `
              <div class="field">
                <label>اكتب خطوات الحل والإجابة النهائية بوضوح:</label>
                <textarea class="textarea" id="essay-input" style="min-height:170px;font-size:1rem" placeholder="اكتب حلك هنا...">${esc(ans.text || "")}</textarea>
                <small>سيتم تصحيح هذا السؤال يدوياً بواسطة ميس إيمان عادل وإضافة درجتك.</small>
              </div>
            ` : `
              <div class="option-list">
                ${(q.options || []).map((opt, idx) => `
                  <button type="button" class="option-card ${ans.optionIndex === idx ? "selected" : ""}" data-opt="${idx}">
                    <span class="option-letter">${q.type === "tf" ? (idx === 0 ? "✓" : "✕") : (letters[idx] || idx + 1)}</span>
                    <span>${esc(opt)}</span>
                  </button>
                `).join("")}
              </div>
            `}

            <div class="q-nav-actions">
              <button class="btn btn-outline" id="prev-q" ${ae.currentIdx === 0 ? "disabled" : ""}>${t("prev_q")}</button>
              <span style="font-size:0.85rem;color:var(--ink-muted);font-weight:700">${t("answered_lbl")}: ${answeredCount} / ${qs.length}</span>
              ${ae.currentIdx < qs.length - 1
                ? `<button class="btn btn-primary" id="next-q">${t("next_q")}</button>`
                : `<button class="btn btn-gold" id="submit-exam-bottom">${t("review_and_submit")}</button>`}
            </div>
          </div>

          <aside class="card q-sidebar">
            <h3 class="card-title" style="font-size:1rem">${t("q_map")}</h3>
            <div class="progress" style="margin-top:10px"><span style="width:${Math.round((answeredCount / qs.length) * 100)}%"></span></div>
            <div style="font-size:0.8rem;color:var(--ink-muted);margin-top:6px;font-weight:700">${answeredCount} / ${qs.length} ${t("answered_lbl")}</div>
            <div class="q-grid">
              ${qs.map((item, i) => {
                const a = ae.answers[item.id];
                const isAns = a && (item.type === "essay" ? (a.text && a.text.trim()) : a.optionIndex !== undefined);
                const cls = `${ae.flags[item.id] ? "flagged" : isAns ? "answered" : ""} ${i === ae.currentIdx ? "current" : ""}`;
                return `<button class="q-dot ${cls}" data-jump="${i}">${i + 1}</button>`;
              }).join("")}
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;font-size:0.78rem;color:var(--ink-muted);margin-bottom:14px">
              <div><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--teal-800);vertical-align:middle"></span> تمت الإجابة</div>
              <div><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--warn);vertical-align:middle"></span> مُعلَّم للمراجعة</div>
              <div><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--line-strong);vertical-align:middle"></span> لم يُجب بعد</div>
            </div>
            <button class="btn btn-gold" style="width:100%" id="submit-exam-side">${t("finish_submit")}</button>
          </aside>
        </div>
      </div>
    `;

    renderMath(document.getElementById("q-stage"));

    document.querySelectorAll("[data-opt]").forEach(btn => {
      btn.onclick = () => {
        ae.answers[q.id] = { optionIndex: Number(btn.dataset.opt) };
        scheduleAutosave();
        renderExamEngine();
      };
    });
    const essay = document.getElementById("essay-input");
    if (essay) {
      essay.oninput = () => {
        ae.answers[q.id] = { text: essay.value };
        scheduleAutosave();
      };
    }
    document.getElementById("flag-btn").onclick = () => {
      ae.flags[q.id] = !ae.flags[q.id];
      renderExamEngine();
    };
    const prev = document.getElementById("prev-q");
    if (prev) prev.onclick = () => { ae.currentIdx--; renderExamEngine(); };
    const next = document.getElementById("next-q");
    if (next) next.onclick = () => { ae.currentIdx++; renderExamEngine(); };
    document.querySelectorAll("[data-jump]").forEach(btn => {
      btn.onclick = () => { ae.currentIdx = Number(btn.dataset.jump); renderExamEngine(); };
    });

    const openConfirm = () => {
      const unanswered = qs.length - answeredCount;
      const flagged = Object.values(ae.flags).filter(Boolean).length;
      showModal("تأكيد تسليم الامتحان", `
        <p style="font-size:0.98rem;line-height:1.7;margin-top:0">هل أنت متأكد من إنهاء الامتحان وتسليم إجاباتك الآن؟</p>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center;margin:16px 0">
          <div style="background:var(--ok-bg);color:var(--ok);padding:12px;border-radius:12px"><strong style="font-size:1.4rem;display:block">${answeredCount}</strong>مجاب</div>
          <div style="background:${unanswered ? "var(--bad-bg)" : "var(--surface-2)"};color:${unanswered ? "var(--bad)" : "var(--ink-muted)"};padding:12px;border-radius:12px"><strong style="font-size:1.4rem;display:block">${unanswered}</strong>غير مجاب</div>
          <div style="background:var(--warn-bg);color:var(--warn);padding:12px;border-radius:12px"><strong style="font-size:1.4rem;display:block">${flagged}</strong>للمراجعة</div>
        </div>
        ${unanswered ? `<p style="color:var(--bad);font-size:0.86rem;font-weight:700">تنبيه: لديك ${unanswered} سؤال بدون إجابة.</p>` : ""}
      `, `
        <button class="btn btn-outline" onclick="document.getElementById('modal-root').innerHTML=''">رجوع للامتحان</button>
        <button class="btn btn-gold" id="confirm-submit-btn">✅ نعم، سلّم الامتحان</button>
      `);
      document.getElementById("confirm-submit-btn").onclick = () => {
        closeModal();
        submitActiveExam();
      };
    };

    document.getElementById("submit-exam-top").onclick = openConfirm;
    document.getElementById("submit-exam-side").onclick = openConfirm;
    const sb = document.getElementById("submit-exam-bottom");
    if (sb) sb.onclick = openConfirm;
  }

  async function submitActiveExam() {
    const ae = state.activeExam;
    if (!ae) return;
    clearInterval(ae.timerId);
    clearTimeout(ae.saveTimer);
    try {
      const spent = Math.floor((Date.now() - ae.startedAtMs) / 1000);
      const res = await api.post(`/api/student/submissions/${encodeURIComponent(ae.submission.id)}/submit`, {
        answers: ae.answers,
        timeSpentSeconds: spent
      });
      state.activeExam = null;
      await loadAllData();
      state.page = "grades";
      render();
      showReviewModal(res);
    } catch (err) {
      toast(err.message, "bad");
    }
  }

  async function openSubmissionReview(subId) {
    try {
      const res = await api.get(`/api/student/submissions/${encodeURIComponent(subId)}`);
      showReviewModal(res);
    } catch (err) { toast(err.message, "bad"); }
  }

  function showReviewModal(payload) {
    const sub = payload.submission;
    const exam = payload.exam;
    const qs = payload.reviewQuestions || [];
    const showAns = payload.showAnswers;
    const isPending = sub.status === "pending_review";
    const g = gradeBadge(sub.percentage);

    const summaryHtml = `
      <div style="background:${isPending ? "var(--warn-bg)" : sub.passed ? "var(--ok-bg)" : "var(--bad-bg)"};padding:20px;border-radius:16px;text-align:center;margin-bottom:18px">
        <div style="font-size:2.4rem;margin-bottom:4px">${isPending ? "⏳" : sub.passed ? "🎉" : "💪"}</div>
        <h3 style="margin:0 0 6px;font-size:1.3rem">${isPending ? "تم تسليم الامتحان بنجاح!" : sub.passed ? "مبروك! أداء رائع يا بطل" : "مجهود طيب، راجع أخطاءك وحاول تتحسن"}</h3>
        ${isPending
          ? `<p style="margin:0;color:var(--warn);font-weight:700">الأسئلة الموضوعية اتصححت تلقائياً (${sub.autoScore})، وفي انتظار تصحيح ميس إيمان للأسئلة المقالية لإعلان الدرجة النهائية.</p>`
          : `<div style="font-size:2rem;font-weight:900;margin:6px 0">${sub.totalScore} / ${sub.maxScore} <span style="font-size:1.1rem">(${sub.percentage}%)</span></div><span class="badge ${g.cls}">${g.label}</span>`
        }
        ${sub.teacherFeedback ? `<div style="margin-top:12px;background:var(--surface);padding:10px 14px;border-radius:11px;font-size:0.9rem"><strong>رسالة ميس إيمان:</strong> ${esc(sub.teacherFeedback)}</div>` : ""}
      </div>
    `;

    const hasPerQDetails = qs.some(q => q.score && Object.keys(q.score).length > 0);
    const questionsHtml = (qs.length && hasPerQDetails) ? qs.map((q, i) => {
      const sc = q.score || {};
      const stAns = q.studentAnswer || {};
      const cls = sc.pending ? "pending" : sc.correct ? "ok" : (q.type === "essay" && sc.earned > 0) ? "ok" : "bad";
      const chosenText = q.type === "essay"
        ? (stAns.text || "لم تتم الإجابة")
        : (stAns.optionIndex !== undefined && q.options[stAns.optionIndex] !== undefined ? q.options[stAns.optionIndex] : "لم تتم الإجابة");

      return `
        <div class="review-q ${cls}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
            <strong>س${i + 1}: ${esc(q.text)}</strong>
            <span class="badge ${sc.pending ? "badge-warn" : sc.correct ? "badge-ok" : "badge-bad"}">${sc.pending ? t("pending_review") : `${sc.earned || 0} / ${q.marks}`}${sc.gradedByAi ? " • AI" : ""}</span>
          </div>
          ${q.image ? `<img src="${esc(api.assetUrl(q.image))}" style="max-height:180px;border-radius:10px;margin:8px 0">` : ""}
          <div style="font-size:0.88rem"><strong>إجابتك:</strong> ${esc(chosenText).replace(/\n/g, "<br>")}</div>
          ${showAns && q.type !== "essay" && !sc.correct ? `<div style="font-size:0.88rem;margin-top:4px;color:var(--ok)"><strong>الإجابة الصحيحة:</strong> ${esc(q.options[q.correctIndex] || "")}</div>` : ""}
          ${showAns && q.modelAnswer ? `<div class="model-box"><strong>الشرح:</strong> ${esc(q.modelAnswer)}</div>` : ""}
          ${sc.note ? `<div style="font-size:0.84rem;margin-top:6px"><strong>تعليق ميس إيمان:</strong> ${esc(sc.note)}</div>` : ""}
        </div>
      `;
    }).join("") : (sub.isOffline ? `<p style="text-align:center;color:var(--ink-muted)">هذا امتحان ورقي تم رصد درجته مباشرة من ميس إيمان عادل.</p>` : `<p style="text-align:center;color:var(--ink-muted)">المراجعة التفصيلية غير مفعلة لهذا الامتحان.</p>`);

    showModal(`تقرير النتيجة: ${exam.title}`, summaryHtml + questionsHtml,
      `<button class="btn btn-primary" onclick="document.getElementById('modal-root').innerHTML=''">إغلاق</button>`, true);
    renderMath(modalRoot());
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

  function bindActionButtons(root) {
    root.querySelectorAll("[data-go]").forEach(btn => {
      btn.onclick = () => { state.page = btn.dataset.go; render(); };
    });
    root.querySelectorAll("[data-start-exam]").forEach(btn => {
      btn.onclick = () => startExam(btn.dataset.startExam);
    });
    root.querySelectorAll("[data-review-sub]").forEach(btn => {
      btn.onclick = () => openSubmissionReview(btn.dataset.reviewSub);
    });
  }

  init();
})();
