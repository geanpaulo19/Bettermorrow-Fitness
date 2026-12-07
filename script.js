// Bettermorrow Fitness - interactions
// All scrolling behaviour uses IntersectionObserver; no scroll listeners.

(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Nav background once the page leaves the top
  const nav = document.querySelector(".nav");
  const navSentinel = document.createElement("div");
  navSentinel.style.cssText = "position:absolute;top:0;height:8px;width:1px;pointer-events:none;";
  document.body.prepend(navSentinel);
  new IntersectionObserver(([entry]) => {
    nav.classList.toggle("scrolled", !entry.isIntersecting);
  }).observe(navSentinel);

  // Scroll reveal
  const revealables = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealables.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.1 }
    );
    revealables.forEach((el) => {
      const siblings = el.parentElement
        ? Array.from(el.parentElement.children).filter((c) => c.classList.contains("reveal"))
        : [el];
      const idx = siblings.indexOf(el);
      el.style.setProperty("--reveal-delay", `${Math.min(idx * 0.08, 0.4)}s`);
      io.observe(el);
    });
  }

  // Mobile menu
  const menuBtn = document.querySelector(".menu-btn");
  const menu = document.getElementById("mobile-menu");
  if (menuBtn && menu) {
    const setMenu = (open) => {
      menu.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.style.overflow = open ? "hidden" : "";
    };
    menuBtn.addEventListener("click", () => setMenu(menu.hidden));
    menu.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => setMenu(false))
    );
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menu.hidden) setMenu(false);
    });
  }

  // Nav scrollspy: highlight the section currently on screen
  const navLinks = document.querySelectorAll(".nav-links a");
  const spyTargets = ["programs", "method", "results", "team", "faq"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if (navLinks.length && spyTargets.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((l) =>
            l.classList.toggle("active", l.getAttribute("href") === "#" + entry.target.id)
          );
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    spyTargets.forEach((el) => spy.observe(el));
  }

  // ============ Coaching application modal ============
  // Wire this up to Google Sheets in 3 minutes:
  // 1. Create a Google Sheet -> Extensions -> Apps Script
  // 2. Paste the code from google-apps-script/Code.gs and save
  // 3. Deploy -> New deployment -> Web app, "Execute as: Me", "Who has access: Anyone"
  // 4. Copy the web app URL into SHEET_ENDPOINT below. Done - rows land in your sheet.
  const SHEET_ENDPOINT = "https://script.google.com/macros/s/AKfycbyN3cFjEA0v_P9GNFVIQVltAWVx3sqhdRWPNHBSY1YrCQQay8HMpNr9b_WUmt43gb9G/exec";

  const applyModal = document.getElementById("apply-modal");
  const applyForm = document.getElementById("apply-form");
  if (applyModal && applyForm) {
    const applyDialog = document.getElementById("apply-dialog") || applyModal.querySelector(".apply-dialog");
    const steps = Array.from(applyForm.querySelectorAll(".fstep"));
    const total = steps.length;
    const bar = document.getElementById("apply-progress-bar");
    const label = document.getElementById("apply-step-label");
    const btnBack = document.getElementById("apply-back");
    const btnNext = document.getElementById("apply-next");
    const nextLabel = document.getElementById("apply-next-label");
    const alertBox = document.getElementById("apply-alert");
    const successBox = document.getElementById("apply-success");
    const progressWrap = applyModal.querySelector(".apply-progress-wrap");
    let cur = 0;
    let lastFocused = null;
    let wasSubmitted = false;

    function show(i) {
      cur = i;
      steps.forEach((s, idx) => { s.hidden = idx !== i; });
      if (bar) bar.style.width = (i / (total - 1)) * 100 + "%";
      if (label) label.textContent = "Step " + (i + 1) + " of " + total;
      if (btnBack) btnBack.hidden = i === 0;
      if (nextLabel) nextLabel.textContent = i === total - 1 ? "Submit application" : (i === 0 ? "Start" : "Continue");
      applyDialog.scrollTop = 0;
    }

    function openApply() {
      lastFocused = document.activeElement;
      applyModal.hidden = false;
      document.body.style.overflow = "hidden";
      applyDialog.focus();
    }

    function closeApply() {
      applyModal.hidden = true;
      document.body.style.overflow = "";
      if (wasSubmitted) resetWizard();
      if (lastFocused) lastFocused.focus();
    }

    function resetWizard() {
      wasSubmitted = false;
      applyForm.reset();
      applyForm.hidden = false;
      successBox.hidden = true;
      if (progressWrap) progressWrap.hidden = false;
      alertBox.hidden = true;
      applyForm.querySelectorAll(".field-error").forEach((e) => { e.hidden = true; });
      applyForm.querySelectorAll(".invalid").forEach((e) => e.classList.remove("invalid"));
      show(0);
    }

    document.querySelectorAll("[data-open-apply]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        openApply();
      });
    });
    applyModal.querySelectorAll("[data-close-apply]").forEach((el) => {
      el.addEventListener("click", closeApply);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !applyModal.hidden) closeApply();
    });

    function setError(el, bad) {
      el.classList.toggle("invalid", bad);
      const field = el.closest(".field") || el.parentElement;
      const err = field.querySelector(".field-error");
      if (err) err.hidden = !bad;
    }

    function validateStep(i) {
      const step = steps[i];
      let ok = true;
      let first = null;
      step.querySelectorAll(".field-error").forEach((e) => { e.hidden = true; });
      step.querySelectorAll("input.invalid, textarea.invalid").forEach((e) => e.classList.remove("invalid"));

      step.querySelectorAll("input[required], textarea[required]").forEach((el) => {
        let bad = !el.value.trim();
        if (!bad && el.type === "email") bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim());
        if (!bad && el.type === "tel") bad = el.value.replace(/\D/g, "").length < 6;
        if (bad) { setError(el, true); ok = false; if (!first) first = el; }
      });

      const age = step.querySelector('input[name="age"]');
      if (age && age.value.trim() && (+age.value < 12 || +age.value > 99)) {
        setError(age, true); ok = false; if (!first) first = age;
      }

      const group = step.querySelector("[data-required]");
      if (group) {
        const any = group.querySelector("input:checked");
        const err = group.parentElement.querySelector(".field-error");
        if (!any && err) { err.hidden = false; ok = false; if (!first) first = group.querySelector("input"); }
      }

      if (first) first.focus({ preventScroll: true });
      return ok;
    }

    function collect() {
      const fd = new FormData(applyForm);
      return {
        name: (fd.get("name") || "").trim(),
        age: (fd.get("age") || "").trim(),
        location: (fd.get("location") || "").trim(),
        goals: (fd.getAll("goals") || []).join(", "),
        looking_for: (fd.get("looking_for") || "").trim(),
        reason: (fd.get("reason") || "").trim(),
        struggles: (fd.get("struggles") || "").trim(),
        readiness: (fd.get("readiness") || "").trim(),
        email: (fd.get("email") || "").trim(),
        phone: (fd.get("phone") || "").trim(),
        instagram: (fd.get("instagram") || "").trim().replace(/^@+/, ""),
      };
    }

    function backupLocal(data) {
      try {
        const key = "bmf_leads";
        const arr = JSON.parse(localStorage.getItem(key) || "[]");
        arr.push({ ...data, timestamp: new Date().toISOString() });
        localStorage.setItem(key, JSON.stringify(arr));
      } catch (e) { /* storage unavailable */ }
    }

    async function sendLead(data) {
      if (!SHEET_ENDPOINT) {
        backupLocal(data);
        console.info("SHEET_ENDPOINT is not set yet - lead saved to localStorage. See google-apps-script/Code.gs for the 3-minute setup.");
        await new Promise((r) => setTimeout(r, 700));
        return;
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 10000);
      try {
        await fetch(SHEET_ENDPOINT, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(data),
          signal: ctrl.signal,
        });
      } finally {
        clearTimeout(timer);
      }
    }

    applyForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (applyForm.querySelector('input[name="website"]').value) return; // honeypot: silently drop bots
      if (cur < total - 1) {
        if (validateStep(cur)) show(cur + 1);
        return;
      }
      if (!validateStep(cur)) return;
      const data = collect();
      btnNext.classList.add("loading");
      if (nextLabel) nextLabel.textContent = "Sending...";
      if (btnBack) btnBack.hidden = true;
      alertBox.hidden = true;
      try {
        await sendLead(data);
        wasSubmitted = true;
        applyForm.hidden = true;
        if (progressWrap) progressWrap.hidden = true;
        successBox.hidden = false;
        applyDialog.scrollTop = 0;
      } catch (err) {
        alertBox.hidden = false;
      } finally {
        btnNext.classList.remove("loading");
        if (nextLabel) nextLabel.textContent = "Submit application";
      }
    });

    if (btnBack) btnBack.addEventListener("click", () => { if (cur > 0) show(cur - 1); });

    show(0);
  }

  // Footer year
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
