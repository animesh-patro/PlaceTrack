
/* PlaceTrack — Student Calendar */

const PT_CAL_KEY = "pt_calendar_events";
const PT_API_URL = "https://placetrack-backend-8v0l.onrender.com/api";

let ptCalDate = new Date();
let ptAdminCalendarEvents = [];

/* ---------------- Helpers ---------------- */

function ptEvents() {
  return PT.read(PT_CAL_KEY, []);
}

function ptSaveEvents(events) {
  PT.write(PT_CAL_KEY, events);
}

function ptEscapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function ptDateOnly(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function ptTodayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/* ---------------- Load Admin Events ---------------- */

async function ptLoadAdminCalendarEvents() {
  const token = sessionStorage.getItem("pt_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${PT_API_URL}/opportunities`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (response.status === 401) {
      sessionStorage.removeItem("pt_token");
      window.location.href = "login.html";
      return;
    }

    if (!response.ok) {
      throw new Error(data.message || "Unable to load placement events.");
    }

    const opportunities = data.opportunities || [];

    ptAdminCalendarEvents = [];

    opportunities.forEach(opp => {
      // Show only active opportunities
      if (opp.status && opp.status !== "Active") return;

      const company = opp.company || "Company";
      const role = opp.role || "Placement Opportunity";

      // Placement drive event
      if (ptDateOnly(opp.driveDate)) {
        ptAdminCalendarEvents.push({
          id: `admin-drive-${opp._id}`,
          title: `${company} - ${role} Drive`,
          date: ptDateOnly(opp.driveDate),
          time: "All day",
          category: "Placement Drive",
          source: "admin"
        });
      }

      // Application deadline event
      if (ptDateOnly(opp.deadline)) {
        ptAdminCalendarEvents.push({
          id: `admin-deadline-${opp._id}`,
          title: `${company} - Application Deadline`,
          date: ptDateOnly(opp.deadline),
          time: "All day",
          category: "Application Deadline",
          source: "admin"
        });
      }
    });

  } catch (error) {
    console.error("Calendar event loading error:", error);
    ptToast(error.message || "Unable to load placement events.", "error");
  }
}

/* ---------------- Get All Events ---------------- */

function ptGetAllCalendarEvents() {
  return [
    ...ptAdminCalendarEvents,
    ...ptEvents().map(event => ({
      ...event,
      source: "student"
    }))
  ];
}

/* ---------------- Render Calendar ---------------- */

function ptRenderCalendar() {
  const grid = document.getElementById("calendar-grid");
  const title = document.getElementById("calendar-title");

  if (!grid || !title) return;

  const year = ptCalDate.getFullYear();
  const month = ptCalDate.getMonth();

  title.textContent = ptCalDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

  const firstDay = new Date(year, month, 1);
  const start = (firstDay.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();

  const events = ptGetAllCalendarEvents();

  grid.innerHTML = "";

  for (let i = 0; i < start; i++) {
    grid.insertAdjacentHTML(
      "beforeend",
      `<div class="calendar-day empty"></div>`
    );
  }

  for (let day = 1; day <= days; day++) {
    const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    const dayEvents = events.filter(event => event.date === date);

    const eventHTML = dayEvents.slice(0, 3).map(event => `
      <div
        class="calendar-event"
        title="${ptEscapeHTML(event.title)}"
        style="${event.source === "admin" ? "border-left:3px solid #2563eb;" : ""}"
      >
        ${event.source === "admin" ? "📢" : "📌"}
        ${ptEscapeHTML(event.title)}
      </div>
    `).join("");

    const moreHTML = dayEvents.length > 3
      ? `<div class="text-muted">+${dayEvents.length - 3} more</div>`
      : "";

    grid.insertAdjacentHTML("beforeend", `
      <div class="calendar-day">
        <div class="day-number">${day}</div>
        ${eventHTML}
        ${moreHTML}
      </div>
    `);
  }
}

/* ---------------- Render Upcoming Events ---------------- */

function ptRenderUpcoming() {
  const wrap = document.getElementById("upcoming-events");

  if (!wrap) return;

  const today = ptTodayString();

  const events = ptGetAllCalendarEvents()
    .filter(event => event.date >= today)
    .sort((a, b) =>
      (a.date + a.time).localeCompare(b.date + b.time)
    )
    .slice(0, 15);

  if (events.length === 0) {
    wrap.innerHTML = `
      <div class="text-muted">
        No upcoming events. Check back later!
      </div>
    `;
    return;
  }

  wrap.innerHTML = events.map(event => `
    <div class="upcoming-item">
      <div>
        <strong>
          ${event.source === "admin" ? "📢 " : "📌 "}
          ${ptEscapeHTML(event.title)}
        </strong>

        <div class="text-muted">
          ${PT.formatDate(event.date)}
          · ${ptEscapeHTML(event.time || "All day")}
          · ${ptEscapeHTML(event.category || "Other")}
        </div>

        <div class="text-muted">
          ${event.source === "admin"
            ? "Published by Admin"
            : "Personal Reminder"}
        </div>
      </div>

      ${event.source === "student" ? `
        <button
          class="btn btn-ghost btn-sm"
          data-delete-event="${ptEscapeHTML(event.id)}"
        >
          Delete
        </button>
      ` : ""}
    </div>
  `).join("");

  // Delete only personal reminders
  wrap.querySelectorAll("[data-delete-event]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.deleteEvent;

      ptSaveEvents(
        ptEvents().filter(event => event.id !== id)
      );

      ptRenderCalendar();
      ptRenderUpcoming();

      ptToast("Reminder deleted.", "success");
    });
  });
}

/* ---------------- Reminder Prefill ---------------- */

function ptHandlePrefill() {
  try {
    const raw = localStorage.getItem("pt_prefill_calendar");

    if (!raw) return;

    const data = JSON.parse(raw);

    document.getElementById("event-title").value =
      data.title || "";

    document.getElementById("event-category").value =
      data.category || "Learning";

    document.getElementById("event-date").value =
      ptTodayString();

    document.getElementById("event-time").value = "19:00";

    localStorage.removeItem("pt_prefill_calendar");

  } catch (error) {
    console.error("Calendar prefill error:", error);
  }
}

/* ---------------- Notifications ---------------- */

function ptCheckCalendarNotifications() {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const now = new Date();

  const currentDate =
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const currentTime =
    `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const sent = PT.read("pt_notified_events", {});

  ptGetAllCalendarEvents().forEach(event => {
    if (
      event.date === currentDate &&
      event.time === currentTime &&
      !sent[event.id]
    ) {
      new Notification("PlaceTrack Reminder", {
        body: event.title
      });

      sent[event.id] = true;
    }
  });

  PT.write("pt_notified_events", sent);
}

/* ---------------- Initialize Calendar ---------------- */

document.addEventListener("DOMContentLoaded", async () => {

  // Month navigation
  document.getElementById("prev-month")?.addEventListener("click", () => {
    ptCalDate.setMonth(ptCalDate.getMonth() - 1);
    ptRenderCalendar();
  });

  document.getElementById("next-month")?.addEventListener("click", () => {
    ptCalDate.setMonth(ptCalDate.getMonth() + 1);
    ptRenderCalendar();
  });

  // Browser notifications
  document.getElementById("enable-notifications")?.addEventListener(
    "click",
    async () => {
      if (!("Notification" in window)) {
        ptToast("Browser notifications are not supported.", "error");
        return;
      }

      const permission = await Notification.requestPermission();

      ptToast(
        permission === "granted"
          ? "Notifications enabled."
          : "Notification permission not granted."
      );
    }
  );

  // Add personal reminder
  document.getElementById("event-form")?.addEventListener(
    "submit",
    event => {
      event.preventDefault();

      const reminder = {
        id: PT.uid("ev"),
        title: document.getElementById("event-title").value.trim(),
        date: document.getElementById("event-date").value,
        time: document.getElementById("event-time").value,
        category: document.getElementById("event-category").value
      };

      if (!reminder.title || !reminder.date || !reminder.time) {
        ptToast("Please fill all reminder details.", "error");
        return;
      }

      const events = ptEvents();
      events.push(reminder);

      ptSaveEvents(events);

      event.target.reset();

      ptRenderCalendar();
      ptRenderUpcoming();

      ptToast("Reminder saved.", "success");
    }
  );

  ptHandlePrefill();

  // Load events published by Admin
  await ptLoadAdminCalendarEvents();

  // Display all events
  ptRenderCalendar();
  ptRenderUpcoming();

  // Refresh Admin events periodically
  setInterval(async () => {
    await ptLoadAdminCalendarEvents();
    ptRenderCalendar();
    ptRenderUpcoming();
  }, 60000);

  // Check notifications
  ptCheckCalendarNotifications();

  setInterval(ptCheckCalendarNotifications, 30000);
});
