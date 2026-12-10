/**
 * CLASSROUTINE — main application script
 * Uttara University · CSE Batch 60-F
 *
 * Vanilla ES-module script shared by every page. Responsibilities:
 *   1. Render the "Today's Classes" list (with an optional date picker).
 *   2. Render the weekly routine table.
 *   3. Render exams (today + next countdown + full routine).
 *   4. Live countdowns (next class, next exam).
 *   5. Shared UI: sticky header, active nav link, mobile menu,
 *      back-to-top button and color-theme toggle.
 *   6. PWA: register the service worker and show an "offline ready" toast.
 *
 * The Announcements / Off-days / Deadlines modules were intentionally removed.
 */

import { timeSlots, routine60F, weekday, exams } from "./data.js";

/* ────────────────────────
   Small utilities
   ──────────────────────── */

const timeSlotMap = Object.fromEntries(timeSlots.map((t) => [t.slot, t]));
const FALLBACK_TIME_SLOT = Object.freeze({ slot: null, start: "--:--", end: "--:--" });

/** Look up a time slot, returning a safe placeholder when it is missing. */
function getTimeSlot(slot) {
  return timeSlotMap[slot] || FALLBACK_TIME_SLOT;
}

function formatCourseTitle(title) {
  const value = String(title ?? "");
  if (value !== value.toLocaleUpperCase()) return value;
  return value
    .toLocaleLowerCase()
    .replace(/^./u, (first) => first.toLocaleUpperCase())
    .replace(/\biot\b/gi, "IoT");
}

const pad2 = (n) => String(n).padStart(2, "0");

/** Escape user/data-supplied strings before injecting them into innerHTML. */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ────────────────────────
   Date helpers
   ──────────────────────── */

/** Parse a "YYYY-MM-DD" string into a local-midnight Date. */
function parseYMDToLocalDate(ymd) {
  return parseDateTimeLocal(ymd) ?? new Date(NaN);
}

/** Parse a "YYYY-MM-DDTHH:MM" string into a local Date. */
function parseDateTimeLocal(dateTimeString) {
  if (typeof dateTimeString !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?$/.test(dateTimeString)) return null;
  const [datePart, timePart = "00:00"] = dateTimeString.split("T");
  const [year, month, day] = datePart.split("-").map((p) => parseInt(p, 10));
  if (![year, month, day].every(Number.isFinite)) return null;
  const [hour, minute] = timePart.split(":").map((p) => parseInt(p, 10));
  const dt = new Date(
    year,
    month - 1,
    day,
    Number.isFinite(hour) ? hour : 0,
    Number.isFinite(minute) ? minute : 0,
    0,
    0,
  );
  if (isNaN(dt.getTime())) return null;
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day || dt.getHours() !== (Number.isFinite(hour) ? hour : 0) || dt.getMinutes() !== (Number.isFinite(minute) ? minute : 0)) return null;
  return dt;
}

/** Format a Date as "YYYY-MM-DD" using local values; "" for invalid dates. */
function formatYMD(date) {
  if (!(date instanceof Date) || isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Human friendly countdown, e.g. "2d 3h 14m 09s". */
function formatCountdown(milliseconds) {
  const ms = Math.max(0, milliseconds);
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((ms % (1000 * 60)) / 1000);
  return `${days > 0 ? days + "d " : ""}${hours}h ${minutes}m ${seconds}s`;
}

/* ────────────────────────
   Routine logic
   ──────────────────────── */

function getClassesForDate(date) {
  const dayName = weekday[date.getDay()];
  return (routine60F.days[dayName] || [])
    .slice()
    .sort((a, b) => a.slot - b.slot);
}

/**
 * Return the Date a class starts on the given day, or null when the
 * class has no valid time slot.
 */
function getClassStartDate(date, classItem) {
  const time = timeSlotMap[classItem.slot];
  if (!time) return null;

  const [hour, minute] = (time.start || "")
    .split(":")
    .map((part) => parseInt(part, 10));
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;

  const startDate = new Date(date);
  startDate.setHours(hour, minute, 0, 0);
  return isNaN(startDate.getTime()) ? null : startDate;
}

/** Find the next class starting after `now`, searching up to 28 days ahead. */
function findNextClassAfter(now) {
  for (let offset = 0; offset < 28; offset += 1) {
    const searchDate = new Date(now);
    searchDate.setDate(now.getDate() + offset);

    for (const classItem of getClassesForDate(searchDate)) {
      const startDate = getClassStartDate(searchDate, classItem);
      if (startDate && startDate.getTime() > now.getTime()) {
        return { classItem, startDate };
      }
    }
  }

  return null;
}

/** Find the next class starting after now, searching up to 28 days ahead. */
function getNextUpcomingClass() {
  return findNextClassAfter(new Date());
}

/* ────────────────────────
   Renderers
   ──────────────────────── */

/** Build a single class card element. */
function buildClassCard(classItem, { current = false } = {}) {
  const time = getTimeSlot(classItem.slot);
  const hasTime = Boolean(timeSlotMap[classItem.slot]);
  const card = document.createElement("article");
  card.className = "class-card" + (current ? " current" : "");
  card.innerHTML = `
    <div class="time" aria-hidden="true">${escapeHtml(hasTime ? `${time.start}–${time.end}` : "Time TBA")}</div>
    <div class="details">
      <h3>${escapeHtml(formatCourseTitle(classItem.courseTitle))}</h3>
      <p>${escapeHtml(classItem.courseCode)} • ${escapeHtml(classItem.type)}</p>
      <p>${escapeHtml(classItem.teacher)} • ${escapeHtml(classItem.room)}</p>
    </div>
  `;
  return card;
}

const classListRenderTokens = new WeakMap();

/** Replace schedule contents with brief, directional motion when appropriate. */
function replaceClassList(container, items, { animateExit = false } = {}) {
  const token = (classListRenderTokens.get(container) || 0) + 1;
  classListRenderTokens.set(container, token);

  const previous = [...container.children];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canAnimate = typeof Element.prototype.animate === "function" && !reduceMotion;

  const animateEntries = () => {
    if (!canAnimate) return;

    [...container.querySelectorAll(".class-card")].forEach((card, index) => {
      const animation = card.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: 260,
          delay: Math.min(index * 38, 152),
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
      );
      animation.finished.then(
        () => animation.cancel(),
        () => {},
      );
    });
  };

  const replace = () => {
    if (classListRenderTokens.get(container) !== token) return;
    container.replaceChildren(...items);
    animateEntries();
  };

  if (!animateExit || !canAnimate || previous.length === 0) {
    replace();
    return;
  }

  previous.forEach((element) => {
    element.getAnimations().forEach((animation) => animation.cancel());
  });

  const exits = previous.map((element, index) =>
    element.animate(
      [
        { opacity: 1, transform: "translateY(0)" },
        { opacity: 0, transform: "translateY(-5px)" },
      ],
      {
        duration: 140,
        delay: Math.min(index * 18, 54),
        easing: "cubic-bezier(0.4, 0, 1, 1)",
        fill: "forwards",
      },
    ),
  );

  Promise.all(exits.map((animation) => animation.finished.catch(() => {}))).then(
    replace,
  );
}

/** Render the "Today's Classes" section (honouring a selected date). */
function renderTodayClasses(selectedYMD, { animateExit = true } = {}) {
  const container = document.querySelector(".class-list");
  if (!container) return;

  const picker = document.getElementById("datePicker");
  const parsedDate = selectedYMD ? parseYMDToLocalDate(selectedYMD) : null;
  const targetDate = parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : new Date();
  const todayYMD = formatYMD(new Date());
  const isToday = formatYMD(targetDate) === todayYMD;
  const dayName = weekday[targetDate.getDay()];
  const classes = getClassesForDate(targetDate);

  // Title + date label
  const heading = document.getElementById("todayHeading");
  const todayDateEl = document.getElementById("todayDate");
  const formatted = targetDate.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  if (heading) heading.textContent = isToday ? "Today’s Classes" : "Classes";
  if (todayDateEl) todayDateEl.textContent = formatted;
  if (picker) picker.value = formatYMD(targetDate);

  if (!classes.length) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.innerHTML = `
      <p>No classes scheduled for ${escapeHtml(dayName)}.</p>
    `;
    replaceClassList(container, [emptyState], { animateExit });
    return;
  }

  const now = new Date();
  const cards = [];
  classes.forEach((classItem) => {
    const time = getTimeSlot(classItem.slot);
    let current = false;
    if (isToday && timeSlotMap[classItem.slot]) {
      const [sh, sm] = time.start.split(":").map((p) => parseInt(p, 10));
      const [eh, em] = time.end.split(":").map((p) => parseInt(p, 10));
      const start = new Date(targetDate).setHours(sh, sm, 0, 0);
      const end = new Date(targetDate).setHours(eh, em, 0, 0);
      current = now.getTime() >= start && now.getTime() <= end;
    }
    cards.push(buildClassCard(classItem, { current }));
  });
  replaceClassList(container, cards, { animateExit });
}

/** Render the full weekly routine table (Time rows × Day columns). */
function renderWeeklyRoutineTable() {
  const container = document.getElementById("table-container");
  if (!container) return;

  // 1. Filter days: Keep only days that have at least one class scheduled in the active routine data
  const activeDays = weekday.filter((dayName) => {
    const classes = routine60F.days[dayName] || [];
    return timeSlots.some((slotInfo) =>
      classes.some((item) => item.slot === slotInfo.slot),
    );
  });

  // 2. Filter time slots: Keep only time slots that have at least one class across the active days
  const activeTimeSlots = timeSlots.filter((slotInfo) => {
    return activeDays.some((dayName) => {
      const classes = routine60F.days[dayName] || [];
      return classes.some((item) => item.slot === slotInfo.slot);
    });
  });

  // 3. Generate a semantic table styled by the shared theme tokens.
  let html = `
        <div class="table-wrap">
            <table class="routine-table">
                <caption class="sr-only">Weekly class routine by day and time slot</caption>
                <thead>
                    <tr>
                        <th scope="col">Time</th>
                        ${activeDays.map((day) => `<th scope="col">${escapeHtml(day)}</th>`).join("")}
                    </tr>
                </thead>
                <tbody>
    `;

  activeTimeSlots.forEach((slotInfo) => {
    html += `<tr><th scope="row">${escapeHtml(slotInfo.start)}–${escapeHtml(slotInfo.end)}</th>`;

    activeDays.forEach((dayName) => {
      const classes = routine60F.days[dayName] || [];
      const classItem = classes.find((item) => item.slot === slotInfo.slot);

      if (classItem) {
        html += `
                    <td>
                        <strong>${escapeHtml(classItem.courseCode)}</strong><br>
                        <span>${escapeHtml(formatCourseTitle(classItem.courseTitle))}</span><br>
                        <small>${escapeHtml(classItem.teacher)} • ${escapeHtml(classItem.type)}</small><br>
                        <small>${escapeHtml(classItem.room)}</small>
                    </td>
                `;
      } else {
        html += `<td class="empty-cell">—</td>`;
      }
    });

    html += `</tr>`;
  });

  html += `</tbody></table></div>`;
  container.innerHTML = html;
}



/** Render exam cards for today + the full exam routine table. */
function renderExams() {
  const examsTodayEl = document.getElementById("examsToday");
  const fullExamEl = document.getElementById("fullExamRoutine");
  if (!examsTodayEl || !fullExamEl) return;

  const todayYMD = formatYMD(new Date());
  const examsSorted = [...exams]
    .map((exam) => ({ ...exam, _dt: parseDateTimeLocal(exam.datetime) }))
    .filter((exam) => exam._dt)
    .sort((a, b) => a._dt - b._dt);

  examsTodayEl.innerHTML = "";
  const todayExams = examsSorted.filter(
    (exam) => formatYMD(exam._dt) === todayYMD,
  );

  if (!todayExams.length) {
    examsTodayEl.innerHTML = `<div class="empty-state">No exam scheduled for today.</div>`;
  } else {
    todayExams.forEach((exam) => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = `
        <div class="meta">${exam._dt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</div>
        <h3>${escapeHtml(formatCourseTitle(exam.courseTitle))}</h3>
        <p>${escapeHtml(exam.courseCode)} • ${escapeHtml(exam.type)}${exam.venue ? ` • ${escapeHtml(exam.venue)}` : ""}</p>
      `;
      examsTodayEl.appendChild(card);
    });
  }

  fullExamEl.innerHTML = `
    <div class="table-wrap">
      <table>
        <caption class="sr-only">Full semester examination routine</caption>
        <thead>
          <tr>
            <th scope="col">Date &amp; Time</th>
            <th scope="col">Type</th>
            <th scope="col">Course</th>
            <th scope="col">Venue</th>
          </tr>
        </thead>
        <tbody>
          ${examsSorted
            .map(
              (exam) => `
            <tr>
              <td>${exam._dt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</td>
              <td>${escapeHtml(exam.type)}</td>
              <td><strong>${escapeHtml(exam.courseCode)}</strong><br><span>${escapeHtml(formatCourseTitle(exam.courseTitle))}</span></td>
              <td>${escapeHtml(exam.venue || "TBA")}</td>
            </tr>
          `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

/* ────────────────────────
   Live countdowns
   ──────────────────────── */

function updateNextClassCountdown() {
  const el = document.getElementById("countdown");
  if (!el) return;

  const nextClass = getNextUpcomingClass();
  if (!nextClass) {
    el.innerHTML = `<p class="countdown-value">No upcoming classes</p>`;
    return;
  }

  const diff = nextClass.startDate - new Date();
  el.innerHTML = `
    <div class="countdown-title">Next class</div>
    <div class="countdown-meta">${escapeHtml(formatCourseTitle(nextClass.classItem.courseTitle))} • ${escapeHtml(nextClass.classItem.courseCode)}</div>
    <div class="countdown-value" role="timer" aria-live="off">${formatCountdown(diff)}</div>
    <div class="countdown-note">Starts ${nextClass.startDate.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} at ${nextClass.startDate.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</div>
  `;
}

function updateNextExamCountdown() {
  const el = document.getElementById("nextExamCountdown");
  if (!el) return;

  const now = new Date();
  const nextExam = exams
    .map((exam) => ({ ...exam, _dt: parseDateTimeLocal(exam.datetime) }))
    .filter((exam) => exam._dt && exam._dt.getTime() > now.getTime())
    .sort((a, b) => a._dt - b._dt)[0];

  if (!nextExam) {
    el.innerHTML = `<p class="countdown-value">No upcoming exams</p>`;
    return;
  }

  el.innerHTML = `
    <div class="countdown-title">Next exam</div>
    <div class="countdown-meta">${escapeHtml(formatCourseTitle(nextExam.courseTitle))} • ${escapeHtml(nextExam.courseCode)}</div>
    <div class="countdown-value" role="timer" aria-live="off">${formatCountdown(nextExam._dt - now)}</div>
    <div class="countdown-note">${nextExam._dt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</div>
  `;
}

/* ────────────────────────
   Shared UI: navigation, theme, back-to-top
   ──────────────────────── */

/** Highlight the nav link matching the current page. */
function setActiveNavItem() {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".top-nav a").forEach((link) => {
    const isActive = link.getAttribute("href") === currentPage;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
  });
}

/** Wire up the mobile hamburger menu. */
function initHamburger() {
  const toggle = document.querySelector(".nav-toggle");
  const nav =
    document.getElementById("primaryNav") || document.querySelector(".top-nav");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    nav.classList.toggle("open", !open);
  });

  // Close the menu after choosing a destination, or on Escape.
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("open");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("open");
      toggle.focus();
    }
  });
}

/* localStorage can throw (private mode, disabled cookies) — fall back to memory. */
const themeStore = {
  memory: null,
  get() {
    try {
      return localStorage.getItem("theme");
    } catch {
      return this.memory;
    }
  },
  set(value) {
    this.memory = value;
    try {
      localStorage.setItem("theme", value);
    } catch {
      /* keep the in-memory value for this session */
    }
  },
};

/** Apply and toggle the colour theme (persisted in localStorage when available). */
function initTheme() {
  const root = document.documentElement;
  const stored = themeStore.get();
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true;
  const theme = stored === "dark" || stored === "light" ? stored : (prefersDark ? "dark" : "light");
  root.setAttribute("data-theme", theme);

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    const sync = () => {
      const dark = root.getAttribute("data-theme") === "dark";
      const themeColor = document.querySelector('meta[name="theme-color"]');
      btn.setAttribute(
        "aria-label",
        dark ? "Switch to light mode" : "Switch to dark mode",
      );
      btn.textContent = dark ? "Light" : "Dark";
      if (themeColor) themeColor.content = dark ? "#111411" : "#f5f6f3";
    };
    sync();
    btn.addEventListener("click", () => {
      const next =
        root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      themeStore.set(next);
      sync();
    });
  });
}

/** Back-to-top button. */
function initScrollUi() {
  const btn = document.getElementById("backToTop");
  if (btn) {
    const update = () => btn.classList.toggle("visible", window.scrollY > 300);
    update();
    window.addEventListener("scroll", update, { passive: true });
    btn.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: "smooth" }),
    );
  }

}

/* ────────────────────────
   PWA: service-worker registration + "offline ready" toast
   ──────────────────────── */

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast._t);
  showToast._t = window.setTimeout(() => toast.classList.remove("show"), 4000);
}

function initPwa() {
  // Offline / online status badge.
  window.addEventListener("offline", () =>
    showToast("You are offline — showing cached content."),
  );
  window.addEventListener("online", () => showToast("Back online."));

  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then((reg) => {
        // The SW is active and at least one page is cached → offline capable.
        if (!navigator.serviceWorker.controller && !reg.active) return;
        let alreadyNotified = false;
        try {
          alreadyNotified =
            localStorage.getItem("offlineReadyNotified") === "1";
        } catch {
          alreadyNotified = false;
        }
        if (alreadyNotified) return;
        showToast("✓ Offline ready — this app works without internet.");
        try {
          localStorage.setItem("offlineReadyNotified", "1");
        } catch {
          /* storage unavailable — the toast may reappear next visit */
        }
      })
      .catch((err) => console.warn("Service worker registration failed:", err));
  });
}

/* ────────────────────────
   Bootstrap
   ──────────────────────── */

function init() {
  // --- Page-specific rendering ---
  if (document.querySelector(".class-list")) renderTodayClasses();
  if (document.getElementById("table-container")) renderWeeklyRoutineTable();
  if (
    document.getElementById("examsToday") ||
    document.getElementById("fullExamRoutine")
  )
    renderExams();

  // Date picker on the "Today" page.
  const picker = document.getElementById("datePicker");
  if (picker) {
    picker.value = formatYMD(new Date());
    picker.addEventListener("change", (event) =>
      renderTodayClasses(event.target.value),
    );
  }
  const todayBtn = document.getElementById("todayBtn");
  if (todayBtn) {
    todayBtn.addEventListener("click", () => renderTodayClasses());
  }

  // --- Shared UI ---
  setActiveNavItem();
  initHamburger();
  initTheme();
  initScrollUi();
  initPwa();

  // --- Live countdowns (single shared interval, only when needed) ---
  const hasClassCountdown = Boolean(document.getElementById("countdown"));
  const hasExamCountdown = Boolean(document.getElementById("nextExamCountdown"));
  if (!hasClassCountdown && !hasExamCountdown) return;

  updateNextClassCountdown();
  updateNextExamCountdown();

  let lastClassKey = null;
  const tick = () => {
    if (hasClassCountdown) {
      updateNextClassCountdown();
      // When the next class changes (it started), re-render the list so the
      // "current" card state is correct without waiting for a manual refresh.
      const nextClass = getNextUpcomingClass();
      const key = nextClass
        ? `${nextClass.classItem.courseCode}|${nextClass.startDate.getTime()}`
        : "none";
      if (lastClassKey !== null && key !== lastClassKey && document.querySelector(".class-list")) {
        renderTodayClasses(undefined, { animateExit: false });
      }
      lastClassKey = key;
    }
    if (hasExamCountdown) updateNextExamCountdown();
  };

  tick();
  window.setInterval(tick, 1000);
}

init();
