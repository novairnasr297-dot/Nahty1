(() => {
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return;
  let prompt = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; });
  const b = document.createElement("button");
  b.textContent = "📲 ثبّت التطبيق";
  b.style.cssText = "position:fixed;bottom:16px;right:16px;z-index:60;background:#c9a654;color:#1c4b50;border:0;padding:10px 16px;border-radius:30px;font:700 15px Cairo,Tahoma,sans-serif;cursor:pointer";
  b.onclick = async () => {
    if (prompt) { prompt.prompt(); await prompt.userChoice; prompt = null; return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    alert(ios ? "على الآيفون: افتح الموقع في Safari، دوس زرار المشاركة، واختار «إضافة إلى الشاشة الرئيسية»."
      : "من قائمة المتصفح ⋮ اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». لو فاتح من واتساب، افتح اللينك في Chrome.");
  };
  addEventListener("appinstalled", () => b.remove());
  document.body.appendChild(b);
})();
