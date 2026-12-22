/**
 * Bilingual AR / EN Localization Engine — Queen of Math (Miss Eman Adel)
 */
(function () {
  const DICT = {
    // Common
    brand_sub_student: { ar: "بوابة الطلاب • ميس إيمان عادل", en: "Student Portal • Miss Eman Adel" },
    brand_sub_teacher: { ar: "بوابة المدرس • ميس إيمان عادل", en: "Teacher Portal • Miss Eman Adel" },
    refresh: { ar: "تحديث", en: "Refresh" },
    logout: { ar: "تسجيل الخروج", en: "Sign Out" },
    save: { ar: "حفظ", en: "Save" },
    cancel: { ar: "إلغاء", en: "Cancel" },
    close: { ar: "إغلاق", en: "Close" },
    delete: { ar: "حذف", en: "Delete" },
    edit: { ar: "تعديل", en: "Edit" },
    search: { ar: "بحث...", en: "Search..." },
    all: { ar: "الكل", en: "All" },
    all_grades: { ar: "كل الصفوف", en: "All Grades" },
    online: { ar: "أونلاين", en: "Online" },
    offline: { ar: "ورقي", en: "Paper" },
    published: { ar: "منشور", en: "Published" },
    draft: { ar: "مسودة", en: "Draft" },
    closed: { ar: "مغلق", en: "Closed" },
    active: { ar: "نشط", en: "Active" },
    suspended: { ar: "موقوف", en: "Suspended" },
    marks: { ar: "درجة", en: "pts" },
    minutes: { ar: "د", en: "min" },
    questions: { ar: "سؤال", en: "Q" },
    exams_word: { ar: "امتحان", en: "exams" },
    points_word: { ar: "نقطة", en: "pts" },
    student_word: { ar: "طالب", en: "students" },
    mcq: { ar: "اختيار من متعدد", en: "Multiple Choice" },
    tf: { ar: "صح أم خطأ", en: "True / False" },
    essay: { ar: "سؤال مقالي", en: "Essay" },
    essay_manual: { ar: "مقالي (تصحيح يدوي / AI)", en: "Essay (Manual / AI)" },
    true_txt: { ar: "صح", en: "True" },
    false_txt: { ar: "خطأ", en: "False" },
    pending_review: { ar: "قيد التصحيح", en: "Pending Review" },
    graded: { ar: "تم التصحيح", en: "Graded" },
    in_progress: { ar: "قيد التنفيذ", en: "In Progress" },
    export_excel: { ar: "تصدير Excel", en: "Export Excel" },
    print: { ar: "طباعة", en: "Print" },
    you: { ar: "أنت", en: "You" },
    dark_mode: { ar: "الوضع الليلي", en: "Dark Mode" },
    light_mode: { ar: "الوضع النهاري", en: "Light Mode" },
    switch_lang: { ar: "EN", en: "عربي" },
    updated_ok: { ar: "تم تحديث البيانات بنجاح", en: "Data refreshed successfully" },
    grade_excellent: { ar: "ممتاز ⭐", en: "Excellent ⭐" },
    grade_vgood: { ar: "جيد جداً", en: "Very Good" },
    grade_good: { ar: "جيد", en: "Good" },
    grade_pass: { ar: "مقبول", en: "Pass" },
    grade_review: { ar: "يحتاج مراجعة", en: "Needs Review" },

    // Student Auth
    stu_hero_title: { ar: "منصة ميس إيمان عادل للرياضيات", en: "Miss Eman Adel Math Platform" },
    stu_hero_desc: {
      ar: "امتحانات تفاعلية، تصحيح فوري، متابعة دقيقة لمستواك وتطور درجاتك، ولوحة شرف لأبطال الرياضيات — كل ده في مكان واحد بأسلوب بسيط وشيك!",
      en: "Interactive exams, instant grading, a sleek progress dashboard, and a live leaderboard for math champions — all in one place!"
    },
    stu_feat_1: { ar: "تصحيح فوري للامتحانات", en: "Instant auto-grading" },
    stu_feat_2: { ar: "داشبورد لتطور درجاتك", en: "Progress dashboard" },
    stu_feat_3: { ar: "لوحة شرف الأوائل", en: "Top students board" },
    teacher_portal_link: { ar: "بوابة المدرس", en: "Teacher Portal" },
    student_portal_link: { ar: "موقع الطلاب", en: "Student Portal" },
    welcome_champ: { ar: "أهلاً بك يا بطل! 👋", en: "Welcome back, Champion! 👋" },
    create_stu_acc: { ar: "إنشاء حساب طالب جديد ✨", en: "Create Student Account ✨" },
    login_sub: { ar: "سجّل دخولك لمتابعة امتحاناتك ودرجاتك", en: "Sign in to view your exams and scores" },
    reg_sub: { ar: "سجّل بياناتك وهيتنشئ لك كود طالب خاص بيك", en: "Register to get your unique student code" },
    tab_login: { ar: "تسجيل الدخول", en: "Sign In" },
    tab_register: { ar: "حساب جديد", en: "Register" },
    login_id_lbl: { ar: "البريد الإلكتروني أو كود الطالب أو الموبايل", en: "Email, Student Code, or Phone" },
    login_id_ph: { ar: "مثال: QM-1001 أو ahmed@student.com", en: "e.g. QM-1001 or ahmed@student.com" },
    password: { ar: "كلمة المرور", en: "Password" },
    enter_platform: { ar: "دخول إلى المنصة", en: "Enter Platform" },
    demo_account: { ar: "حساب تجريبي جاهز:", en: "Demo student account:" },
    stu_code: { ar: "كود الطالب", en: "Student Code" },
    autofill_demo: { ar: "تعبئة تلقائية وتجربة سريعة", en: "Auto-fill demo credentials" },
    full_name: { ar: "الاسم ثلاثي", en: "Full Name" },
    grade_level: { ar: "الصف الدراسي", en: "Grade Level" },
    group_lbl: { ar: "المجموعة", en: "Group" },
    email_lbl: { ar: "البريد الإلكتروني", en: "Email Address" },
    stu_phone: { ar: "رقم موبايل الطالب", en: "Student Phone" },
    parent_phone: { ar: "رقم ولي الأمر", en: "Parent Phone" },
    create_and_enter: { ar: "إنشاء الحساب والدخول", en: "Create Account & Enter" },

    // Student Nav & Titles
    s_nav_dashboard: { ar: "الرئيسية", en: "Dashboard" },
    s_nav_exams: { ar: "الامتحانات", en: "Exams" },
    s_nav_grades: { ar: "درجاتي وتقاريري", en: "My Grades" },
    s_nav_leaderboard: { ar: "لوحة الشرف", en: "Leaderboard" },
    s_nav_profile: { ar: "حسابي", en: "My Profile" },
    s_title_dashboard: { ar: "لوحة الطالب — الرئيسية", en: "Student Dashboard" },
    s_title_exams: { ar: "الامتحانات المتاحة", en: "Available Exams" },
    s_title_grades: { ar: "سجل الدرجات والتقارير", en: "Grades & Reports" },
    s_title_leaderboard: { ar: "لوحة الشرف وأوائل الدفعة", en: "Honor Roll & Leaderboard" },
    s_title_profile: { ar: "إعدادات الحساب", en: "Account Settings" },

    // Student Dashboard
    s_hero_greet: { ar: "أهلاً بك يا {name}! جاهز تتحدى نفسك النهارده؟", en: "Welcome, {name}! Ready for today's challenge?" },
    s_hero_next: {
      ar: "عندك امتحان متاح دلوقتي: «{title}» — ركّز وابدأ لما تكون جاهز، وبالتوفيق من ميس إيمان عادل!",
      en: "You have an open exam: \"{title}\" — take a deep breath and good luck from Miss Eman Adel!"
    },
    s_hero_done: {
      ar: "ممتاز! أنجزت كل الامتحانات الأونلاين المتاحة حالياً. راجع درجاتك وتقاريرك وشوف ترتيبك على دفعتك!",
      en: "Awesome! You completed all available online exams. Review your reports and check your rank!"
    },
    start_exam_now: { ar: "🚀 ابدأ الامتحان الآن", en: "🚀 Start Exam Now" },
    resume_exam: { ar: "▶ استكمال الامتحان", en: "▶ Resume Exam" },
    view_my_grades: { ar: "📊 عرض كشف درجاتي", en: "📊 View My Grades" },
    your_rank: { ar: "🏆 ترتيبك:", en: "🏆 Your Rank:" },
    completed_exams: { ar: "الامتحانات المنجزة", en: "Completed Exams" },
    avg_score: { ar: "متوسط درجاتك", en: "Average Score" },
    best_score: { ar: "أعلى درجة", en: "Highest Score" },
    excellence_pts: { ar: "نقاط التميز", en: "Excellence Points" },
    pass_rate: { ar: "معدل النجاح:", en: "Pass Rate:" },
    of_exams: { ar: "من {n} امتحان", en: "of {n} exams" },
    pending_count: { ar: "{n} قيد التصحيح", en: "{n} pending review" },
    rank_sub: { ar: "المركز {r} على الدفعة", en: "Rank #{r} in grade" },
    progress_curve: { ar: "📈 منحنى تطور مستواك", en: "📈 Performance Trend" },
    progress_sub: { ar: "نسبتك المئوية في كل امتحان مرصود (أونلاين + ورقي)", en: "Your percentage across all graded online & paper exams" },
    mastery_rate: { ar: "🎯 معدل الإتقان", en: "🎯 Mastery Rate" },
    mastery_sub: { ar: "ملخص أدائك التراكمي", en: "Cumulative score summary" },
    passed_lbl: { ar: "اجتياز", en: "Passed" },
    pending_lbl: { ar: "قيد المراجعة", en: "Pending" },
    total_marks_lbl: { ar: "مجموع درجاتك", en: "Total Earned" },
    announcements_title: { ar: "📢 إعلانات وتنبيهات ميس إيمان", en: "📢 Announcements from Miss Eman" },
    announcements_sub: { ar: "آخر أخبار الحصص والامتحانات", en: "Latest class & exam updates" },
    top_students: { ar: "🏆 أوائل الدفعة", en: "🏆 Top Students" },
    view_all: { ar: "عرض الكل", en: "View All" },
    recent_exams_title: { ar: "📝 الامتحانات المتاحة والحديثة", en: "📝 Available & Recent Exams" },
    all_exams: { ar: "كل الامتحانات", en: "All Exams" },
    miss_eman_note: { ar: "ملاحظة ميس إيمان:", en: "Miss Eman's Note:" },
    view_result_details: { ar: "👁 عرض النتيجة والتفاصيل", en: "👁 View Result & Details" },
    graded_by_teacher: { ar: "تُرصد الدرجة من ميس إيمان", en: "Graded offline by Miss Eman" },
    exam_closed: { ar: "انتهى موعد الامتحان", en: "Exam Closed" },
    solved_badge: { ar: "✅ تم الحل", en: "✅ Completed" },
    filter_available: { ar: "متاحة للحل", en: "Available" },
    filter_done: { ar: "تم حلها", en: "Completed" },
    filter_pending: { ar: "قيد التصحيح", en: "Pending" },
    filter_offline: { ar: "ورقية", en: "Paper" },
    search_exam_ph: { ar: "🔍 ابحث عن امتحان...", en: "🔍 Search exams..." },
    print_report: { ar: "🖨 طباعة كشف الدرجات", en: "🖨 Print Report Card" },
    grade_sheet_title: { ar: "📊 كشف درجات الطالب:", en: "📊 Grade Report:" },
    full_ranking: { ar: "📋 الترتيب الكامل للدفعة", en: "📋 Full Grade Ranking" },
    personal_info: { ar: "👤 بياناتي الشخصية", en: "👤 Personal Information" },
    change_pw: { ar: "🔒 تغيير كلمة المرور", en: "🔒 Change Password" },
    current_pw: { ar: "كلمة المرور الحالية", en: "Current Password" },
    new_pw: { ar: "كلمة المرور الجديدة", en: "New Password" },
    update_pw: { ar: "تحديث كلمة المرور", en: "Update Password" },
    save_changes: { ar: "💾 حفظ التعديلات", en: "💾 Save Changes" },

    // Exam Engine
    submit_exam: { ar: "✅ تسليم الامتحان", en: "✅ Submit Exam" },
    prev_q: { ar: "→ السؤال السابق", en: "← Previous" },
    next_q: { ar: "السؤال التالي ←", en: "Next →" },
    review_and_submit: { ar: "✅ مراجعة وتسليم", en: "✅ Review & Submit" },
    flag_for_review: { ar: "⚐ تحديد للمراجعة", en: "⚐ Flag for Review" },
    flagged: { ar: "🚩 مُعلَّم للمراجعة", en: "🚩 Flagged" },
    q_map: { ar: "خريطة الأسئلة", en: "Question Navigator" },
    answered_lbl: { ar: "تمت الإجابة", en: "Answered" },
    unanswered_lbl: { ar: "لم يُجب بعد", en: "Unanswered" },
    finish_submit: { ar: "إنهاء وتسليم الامتحان", en: "Finish & Submit" },
    autosaved: { ar: "تم الحفظ تلقائياً ✓", en: "Auto-saved ✓" },
    saving: { ar: "جاري الحفظ...", en: "Saving..." },
    essay_ph: { ar: "اكتب حلك هنا...", en: "Write your step-by-step solution here..." },
    essay_hint: { ar: "سيتم تصحيح هذا السؤال بواسطة ميس إيمان عادل (أو مساعد AI) وإضافة درجتك.", en: "This question will be graded by Miss Eman Adel (or the AI assistant)." },
    confirm_submit_title: { ar: "تأكيد تسليم الامتحان", en: "Confirm Submission" },
    confirm_submit_body: { ar: "هل أنت متأكد من إنهاء الامتحان وتسليم إجاباتك الآن؟", en: "Are you sure you want to finish and submit your exam now?" },
    back_to_exam: { ar: "رجوع للامتحان", en: "Return to Exam" },
    yes_submit: { ar: "✅ نعم، سلّم الامتحان", en: "✅ Yes, Submit" },

    // Teacher Auth & Nav
    t_hero_title: { ar: "لوحة تحكم المدرس — ميس إيمان عادل", en: "Teacher Control Panel — Miss Eman Adel" },
    t_hero_desc: {
      ar: "صمّمي امتحاناتك بحرية تامة (أونلاين وورقية)، استخدمي مساعد الذكاء الاصطناعي لتوليد الأسئلة من صور وملفات وتصحيح المقالي أوتوماتيك، وارصدي درجات كل طالب لحظياً!",
      en: "Build online or paper exams freely, use the AI Agent to generate questions from images/files and auto-grade essays, and sync every grade instantly with students!"
    },
    t_feat_1: { ar: "توليد أسئلة بـ AI من صور وملفات", en: "AI Exam Generator" },
    t_feat_2: { ar: "تصحيح مقالي أوتوماتيك بـ AI", en: "AI Essay Auto-Grading" },
    t_feat_3: { ar: "إحصائيات وتصدير Excel", en: "Analytics & Excel Export" },
    t_login_title: { ar: "تسجيل دخول المدرس 👑", en: "Teacher Sign In 👑" },
    t_login_sub: { ar: "منطقة خاصة بإدارة منصة Queen of Math", en: "Restricted management area for Queen of Math" },
    enter_dashboard: { ar: "دخول لوحة التحكم", en: "Enter Dashboard" },
    default_login: { ar: "بيانات الدخول الافتراضية:", en: "Default credentials:" },
    t_nav_dashboard: { ar: "لوحة التحكم", en: "Dashboard" },
    t_nav_exams: { ar: "إدارة الامتحانات", en: "Manage Exams" },
    t_nav_builder: { ar: "إنشاء / تعديل امتحان", en: "Exam Builder" },
    t_nav_ai: { ar: "مساعد AI الذكي", en: "AI Agent Assistant" },
    t_nav_grades: { ar: "رصد وتصحيح الدرجات", en: "Grades & Review" },
    t_nav_students: { ar: "الطلاب والحسابات", en: "Students & Accounts" },
    t_nav_announcements: { ar: "الإعلانات والتنبيهات", en: "Announcements" },
    t_nav_settings: { ar: "الإعدادات", en: "Settings" },
    open_student_site: { ar: "فتح موقع الطلاب", en: "Open Student Site" },
    t_welcome: { ar: "أهلاً بكِ يا ميس إيمان عادل 👑", en: "Welcome back, Miss Eman Adel 👑" },
    t_welcome_sub: { ar: "كل تعديل أو امتحان أو درجة ترصديها هنا بتتحدث لحظياً في موقع الطلاب.", en: "Every exam, grade, or update here syncs immediately with the Student Portal." },
    new_exam: { ar: "➕ امتحان جديد", en: "➕ New Exam" },
    record_manual_grade: { ar: "📋 رصد درجة يدوية", en: "📋 Record Grade" },
    add_student: { ar: "🎓 طالب جديد", en: "🎓 Add Student" },
    ai_generate_short: { ar: "🤖 توليد أسئلة AI", en: "🤖 AI Question Gen" },
    total_students: { ar: "إجمالي الطلاب", en: "Total Students" },
    exams_kpi: { ar: "الامتحانات", en: "Exams" },
    pending_manual: { ar: "قيد التصحيح اليدوي", en: "Pending Grading" },
    overall_avg: { ar: "متوسط الدرجات العام", en: "Overall Average" },
    overall_pass: { ar: "🎯 معدل النجاح العام", en: "🎯 Overall Pass Rate" },
    avg_by_exam: { ar: "📊 متوسط درجات الطلاب حسب الامتحان", en: "📊 Average Score by Exam" },
    recent_subs: { ar: "🕒 أحدث التسليمات", en: "🕒 Recent Submissions" },
    top_platform: { ar: "👑 أوائل المنصة", en: "👑 Top Students" },
    grade_now: { ar: "تصحيح الآن", en: "Grade Now" },
    view_edit: { ar: "عرض / تعديل", en: "View / Edit" },
    needs_grading: { ar: "يحتاج تصحيح", en: "Needs Grading" },
    new_online_exam: { ar: "➕ إنشاء امتحان أونلاين", en: "➕ New Online Exam" },
    new_offline_exam: { ar: "📄 امتحان ورقي (لرصد الدرجات)", en: "📄 New Paper Exam" },

    // AI Agent
    ai_title: { ar: "🤖 مساعد الذكاء الاصطناعي — AI Agent", en: "🤖 AI Agent Assistant" },
    ai_subtitle: {
      ar: "اربطي Gemini API لتوليد الأسئلة من الصور والملفات (PDF/صور/نص) وتصحيح الأسئلة المقالية أوتوماتيك.",
      en: "Connect Gemini API to generate math questions from images/files (PDF/images/text) and auto-grade essay answers."
    },
    ai_connected: { ar: "🟢 متصل ومفعّل", en: "🟢 Connected & Active" },
    ai_not_connected: { ar: "🟡 يحتاج مفتاح API", en: "🟡 API Key Required" },
    ai_settings_card: { ar: "⚙️ إعدادات الربط مع AI (Google Gemini)", en: "⚙️ AI Connection Settings (Google Gemini)" },
    ai_api_key: { ar: "مفتاح Gemini API Key", en: "Gemini API Key" },
    ai_model: { ar: "الموديل", en: "Model" },
    ai_auto_grade_toggle: { ar: "تصحيح المقالي أوتوماتيك بالـ AI فور تسليم الطالب", en: "Auto-grade essay questions with AI on student submit" },
    ai_tone: { ar: "تعليمات التصحيح للمساعد (اختياري)", en: "Custom AI Grading Instructions (optional)" },
    ai_test_btn: { ar: "🔌 اختبار الاتصال", en: "🔌 Test Connection" },
    ai_gen_card: { ar: "✨ توليد امتحان / أسئلة من صور أو ملفات أو وصف", en: "✨ Generate Exam / Questions from Files, Images, or Prompt" },
    ai_upload_hint: { ar: "اسحبي أو اختاري صور أسئلة / صفحات كتاب / ملف PDF / ملف نصي (حد أقصى 5 ملفات)", en: "Upload question photos, textbook pages, PDF, or TXT files (up to 5 files)" },
    ai_prompt_lbl: { ar: "اوصفـي الدرس أو المطلوب (اختياري لو رفعتي ملف/صورة)", en: "Describe the topic or instructions (optional if you uploaded files)" },
    ai_q_count: { ar: "عدد الأسئلة", en: "Questions Count" },
    ai_difficulty: { ar: "مستوى الصعوبة", en: "Difficulty" },
    ai_diff_easy: { ar: "سهل", en: "Easy" },
    ai_diff_med: { ar: "متوسط", en: "Medium" },
    ai_diff_hard: { ar: "متقدم / صعب", en: "Challenging / Hard" },
    ai_out_lang: { ar: "لغة الأسئلة", en: "Questions Language" },
    ai_generate_btn: { ar: "✨ توليد الأسئلة الآن", en: "✨ Generate Questions Now" },
    ai_load_to_builder: { ar: "📥 إرسال لمحرر الامتحانات للتعديل والنشر", en: "📥 Load into Exam Builder" },
    ai_bulk_grade_card: { ar: "⚡ تصحيح التسليمات المقالية المعلّقة بالـ AI", en: "⚡ Auto-Grade Pending Essay Submissions with AI" },
    ai_grade_this_btn: { ar: "🤖 تصحيح بالـ AI", en: "🤖 Grade with AI" },
    ai_suggest_btn: { ar: "✨ اقتراح درجة وتعليق بـ AI", en: "✨ AI Suggest Score & Feedback" }
  };

  const GRADE_MAP = {
    "الصف الثالث الإعدادي": "3rd Prep (Grade 9)",
    "الصف الأول الثانوي": "1st Secondary (Grade 10)",
    "الصف الثاني الثانوي": "2nd Secondary (Grade 11)",
    "الصف الثالث الثانوي": "3rd Secondary (Grade 12)",
    "الكل": "All Grades"
  };

  const GROUP_MAP = {
    "مجموعة السبت والثلاثاء 4 م": "Sat & Tue 4 PM Group",
    "مجموعة الأحد والأربعاء 6 م": "Sun & Wed 6 PM Group",
    "مجموعة الاثنين والخميس 5 م": "Mon & Thu 5 PM Group",
    "أونلاين فقط": "Online Only",
    "مجموعة عامة": "General Group",
    "الإدارة": "Admin"
  };

  function getLang() {
    return localStorage.getItem("qm_lang") || "ar";
  }

  function applyLang(lang) {
    const l = lang === "en" ? "en" : "ar";
    localStorage.setItem("qm_lang", l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === "en" ? "ltr" : "rtl";
    return l;
  }

  function toggleLang() {
    return applyLang(getLang() === "ar" ? "en" : "ar");
  }

  function t(key, vars) {
    const l = getLang();
    const entry = DICT[key];
    let str = entry ? (entry[l] || entry.ar || key) : key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
      });
    }
    return str;
  }

  function tGrade(g) {
    if (getLang() === "en" && GRADE_MAP[g]) return GRADE_MAP[g];
    return g;
  }

  function tGroup(g) {
    if (getLang() === "en" && GROUP_MAP[g]) return GROUP_MAP[g];
    return g;
  }

  // Apply saved direction immediately before render
  applyLang(getLang());

  window.QMI18N = { getLang, applyLang, toggleLang, t, tGrade, tGroup, isEn: () => getLang() === "en" };
})();
