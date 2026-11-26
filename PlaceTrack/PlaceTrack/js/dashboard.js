
/* ==========================================================================
   PlaceTrack — dashboard.js
   Backend-connected student and admin dashboards.
   ========================================================================== */

/* ---------------- API Configuration ---------------- */

const PT_API = "https://placetrack-backend-8v0l.onrender.com/api";

function ptGetToken() {
  return sessionStorage.getItem("pt_token");
}

async function ptApiRequest(endpoint, options = {}) {
  const token = ptGetToken();

  const response = await fetch(`${PT_API}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}


/* ---------------- Student Statistics ---------------- */

function ptComputeStudentStats() {
  const applications = PT.getApplications();

  return {
    total: applications.length,
    tests: PT_SAMPLE_EVENTS.filter(
      e => e.type === "Online Assessment"
    ).length,
    interviews: PT_SAMPLE_EVENTS.filter(
      e => e.type.includes("Interview")
    ).length,
    selected: applications.filter(
      a => a.status === "Selected"
    ).length,
    rejected: applications.filter(
      a => a.status === "Rejected"
    ).length
  };
}


/* ---------------- Readiness Score ---------------- */

function ptReadinessScore() {
  const profile = PT.getProfile();
  const applications = PT.getApplications();
  const checklist = PT.getChecklistState();

  let score = 0;

  if (profile) {
    score += profile.fullName && profile.email && profile.college ? 20 : 10;
    score += profile.phone ? 10 : 0;
    score += profile.skills?.length ? 15 : 0;
  }

  score += applications.length ? 20 : 0;

  score += applications.some(
    app => app.status.includes("Interview")
  ) ? 15 : 0;

  const completedTasks = Object.values(checklist).filter(Boolean).length;

  score += Math.min(20, completedTasks * 2);

  return Math.min(100, score);
}


function ptRenderReadiness() {
  const wrap = document.getElementById("dash-readiness");

  if (!wrap) return;

  const score = ptReadinessScore();
  const label = document.getElementById("dash-readiness-label");

  if (label) {
    label.textContent =
      score >= 75 ? "Ready" :
      score >= 45 ? "On track" :
      "Getting started";
  }

  wrap.innerHTML = `
    <div class="stat-num">${score}%</div>
    <p class="text-muted">
      Complete your profile, add skills, apply to suitable roles,
      and finish preparation tasks to improve your score.
    </p>
  `;
}


/* ---------------- Deadlines ---------------- */

function ptRenderDeadlines() {
  const wrap = document.getElementById("dash-deadlines");

  if (!wrap) return;

  const upcoming = PT.getApplications()
    .filter(app =>
      app.deadline &&
      !["Selected", "Rejected"].includes(app.status)
    )
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 3);

  wrap.innerHTML = upcoming.length
    ? upcoming.map(app => `
        <div class="event-card">
          <div class="event-date-box">
            <div class="d">
              ${Math.max(0, Math.ceil(
                (new Date(app.deadline) - new Date()) / 86400000
              ))}
            </div>
            <div class="m">days</div>
          </div>
          <div class="event-info">
            <h4>${app.company} — ${app.role}</h4>
            <div class="sub">
              ${app.status} · Apply by ${PT.formatDate(app.deadline)}
            </div>
          </div>
        </div>
      `).join("")
    : `<div class="empty-state"><p>No upcoming deadlines.</p></div>`;
}


/* ---------------- Student Opportunities ---------------- */

async function ptLoadStudentOpportunities() {
  const oppList = document.getElementById("dash-opportunities");

  if (!oppList) return;

  try {
    const data = await ptApiRequest("/opportunities");
    const opportunities = data.opportunities || [];
    const profile = PT.getProfile();

    oppList.innerHTML = opportunities.length
      ? opportunities
          .sort((a, b) =>
            ptOpportunityMatchScore(b, profile) -
            ptOpportunityMatchScore(a, profile)
          )
          .slice(0, 3)
          .map(o => `
            <div class="event-card">
              <div class="opp-co-logo">
                ${(o.company || "PT").slice(0, 2).toUpperCase()}
              </div>
              <div class="event-info">
                <h4>${o.company} — ${o.role}</h4>
                <div class="sub">
                  ${o.location || "Not specified"} ·
                  ${o.ctc || "Not specified"} ·
                  Apply by ${o.deadline ? PT.formatDate(o.deadline) : "Not specified"}
                </div>
              </div>
              <span class="badge badge-applied">${o.type}</span>
            </div>
          `).join("")
      : `<div class="empty-state"><p>No active opportunities available.</p></div>`;

  } catch (error) {
    console.error("Student Opportunities Error:", error);
    oppList.innerHTML =
      `<div class="empty-state"><p>Unable to load opportunities.</p></div>`;
  }
}


/* ---------------- Student Dashboard ---------------- */

function ptRenderStudentDashboard() {
  const statsWrap = document.getElementById("dash-stats");

  if (!statsWrap) return;

  const stats = ptComputeStudentStats();

  ptRenderReadiness();
  ptRenderDeadlines();

  statsWrap.innerHTML = `
    <div class="stat-card">
      <div class="stat-num">${stats.total}</div>
      <div class="stat-label">Total Applications</div>
    </div>

    <div class="stat-card accent-amber">
      <div class="stat-num">${stats.tests}</div>
      <div class="stat-label">Upcoming Tests</div>
    </div>

    <div class="stat-card accent-teal">
      <div class="stat-num">${stats.interviews}</div>
      <div class="stat-label">Upcoming Interviews</div>
    </div>

    <div class="stat-card accent-teal">
      <div class="stat-num">${stats.selected}</div>
      <div class="stat-label">Selected</div>
    </div>

    <div class="stat-card accent-coral">
      <div class="stat-num">${stats.rejected}</div>
      <div class="stat-label">Rejected</div>
    </div>
  `;

  ptLoadStudentOpportunities();

  const recentApps = document.getElementById(
    "dash-recent-applications"
  );

  if (recentApps) {
    const applications = PT.getApplications().slice(0, 4);

    recentApps.innerHTML = applications.map(a => `
      <tr>
        <td><b>${a.company}</b></td>
        <td>${a.role}</td>
        <td>
          <span class="badge ${PT.badgeClass(a.status)}">
            ${a.status}
          </span>
        </td>
      </tr>
    `).join("");
  }

  const eventsList = document.getElementById("dash-events");

  if (eventsList) {
    eventsList.innerHTML = PT_SAMPLE_EVENTS
      .slice(0, 3)
      .map(ptRenderEventCard)
      .join("");
  }
}


/* ---------------- Event Card ---------------- */

function ptRenderEventCard(ev) {
  const d = new Date(ev.date + "T00:00:00");
  const day = isNaN(d) ? "--" : d.getDate();

  const month = isNaN(d)
    ? ""
    : d.toLocaleDateString("en-IN", { month: "short" });

  return `
    <div class="event-card">
      <div class="event-date-box">
        <div class="d">${day}</div>
        <div class="m">${month}</div>
      </div>
      <div class="event-info">
        <h4>${ev.company} — ${ev.type}</h4>
        <div class="sub">${ev.time} · ${ev.notes}</div>
        <div class="event-tags">
          <span class="badge badge-applied">${ev.type}</span>
          <span class="badge badge-technical">${ev.status}</span>
        </div>
      </div>
    </div>
  `;
}


/* ---------------- Interviews Page ---------------- */

function ptRenderInterviewsPage() {
  const testsList = document.getElementById("interviews-tests");
  const interviewsList = document.getElementById("interviews-list");

  if (!testsList && !interviewsList) return;

  const events = PT.read("pt_events", PT_SAMPLE_EVENTS);

  if (testsList) {
    const tests = events.filter(
      e => e.type === "Online Assessment"
    );

    testsList.innerHTML = tests.length
      ? tests.map(ptRenderEventCard).join("")
      : `<div class="empty-state"><div class="ic">📝</div><p>No tests scheduled yet.</p></div>`;
  }

  if (interviewsList) {
    const interviews = events.filter(
      e => e.type.includes("Interview")
    );

    interviewsList.innerHTML = interviews.length
      ? interviews.map(ptRenderEventCard).join("")
      : `<div class="empty-state"><div class="ic">🎤</div><p>No interviews scheduled yet.</p></div>`;
  }
}


/* ---------------- Admin Dashboard ---------------- */


let PT_ADMIN_APPLICATIONS = [];

const PT_ADMIN_STATS = {
  students: 482,
  companies: 36
};


async function ptRenderAdminDashboard() {
  const statsWrap = document.getElementById("admin-stats");

  if (!statsWrap) return;

  const token = ptGetToken();

  if (
    !token ||
    sessionStorage.getItem("pt_user_role") !== "admin"
  ) {
    window.location.href = "admin-login.html";
    return;
  }

  const oppTable = document.getElementById("admin-opp-tbody");

  try {
    // Load opportunities
    const data = await ptApiRequest("/opportunities");
    const opportunities = data.opportunities || [];

    const activeOpportunityCount = opportunities.filter(
      o => o.status === "Active"
    ).length;

    // Load student applications
    const applicationData = await ptApiRequest(
      "/applications/admin/all"
    );

    PT_ADMIN_APPLICATIONS = applicationData.applications || [];

    const applications = PT_ADMIN_APPLICATIONS;

    // Search and filter opportunities
    const search = (
      document.getElementById("admin-opp-search")?.value || ""
    ).toLowerCase().trim();

    const type =
      document.getElementById("admin-opp-type")?.value || "";

    const filtered = opportunities.filter(o => {
      const matchesSearch =
        !search ||
        (o.company || "").toLowerCase().includes(search) ||
        (o.role || "").toLowerCase().includes(search);

      return matchesSearch && (!type || o.type === type);
    });

    // Admin statistics
    statsWrap.innerHTML = `
      <div class="stat-card">
        <div class="stat-num">${PT_ADMIN_STATS.students}</div>
        <div class="stat-label">Total Students</div>
      </div>

      <div class="stat-card accent-amber">
        <div class="stat-num">${PT_ADMIN_STATS.companies}</div>
        <div class="stat-label">Total Companies</div>
      </div>

      <div class="stat-card accent-teal">
        <div class="stat-num">${activeOpportunityCount}</div>
        <div class="stat-label">Active Opportunities</div>
      </div>

      <div class="stat-card">
        <div class="stat-num">${applications.length}</div>
        <div class="stat-label">Total Applications</div>
      </div>
    `;

    // Display opportunities
    if (oppTable) {
      oppTable.innerHTML = filtered.length
        ? filtered.map(o => `
          <tr>
            <td><b>${o.company}</b></td>
            <td>${o.role}</td>
            <td>${o.type}</td>
            <td>${o.location || "Not specified"}</td>
            <td>
              ${o.deadline ? PT.formatDate(o.deadline) : "Not specified"}
            </td>
            <td>
              <span class="badge badge-selected">${o.status}</span>
            </td>
            <td>
              <button
                class="btn btn-outline btn-sm"
                type="button"
                data-admin-edit="${o._id}">
                ✏️ Edit
              </button>

              <button
                class="icon-btn danger"
                title="Remove opportunity"
                data-admin-delete="${o._id}">
                🗑
              </button>
            </td>
          </tr>
        `).join("")
        : `<tr><td colspan="7">No opportunities found.</td></tr>`;
    }

    // Student application overview
    const overview = document.getElementById(
      "admin-application-overview"
    );

    if (overview) {
      const statusOptions = [
        "Saved",
        "Applied",
        "Assessment",
        "Technical Interview",
        "HR Interview",
        "Selected",
        "Rejected"
      ];

      // Count applications by status
      const counts = statusOptions.reduce((result, status) => {
        result[status] = applications.filter(
          a => a.status === status
        ).length;

        return result;
      }, {});

      // Display application statistics and table
      overview.innerHTML = `
        <div class="event-tags">
          ${statusOptions.map(status => `
            <span class="badge ${PT.badgeClass(status)}">
              ${status}: ${counts[status]}
            </span>
          `).join(" ")}
        </div>

        <div style="overflow-x:auto; margin-top:20px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Company</th>
                <th>Role</th>
                <th>Applied Date</th>
                <th>Status</th>
                <th>Update Status</th>
              </tr>
            </thead>

            <tbody>
              ${
                applications.length
                  ? applications.map(app => `
                    <tr>
                      <td>
                        ${app.student?.name || "Unknown"}
                        <br>
                        <small>${app.student?.email || ""}</small>
                      </td>

                      <td>${app.company || "-"}</td>
                      <td>${app.role || "-"}</td>

                      <td>
                        ${app.appliedDate
                          ? PT.formatDate(app.appliedDate)
                          : "-"}
                      </td>

                      <td>
                        <span class="badge ${PT.badgeClass(app.status)}">
                          ${app.status}
                        </span>
                      </td>

                      <td>
                        <select data-application-status="${app._id}">
                          ${statusOptions.map(status => `
                            <option
                              value="${status}"
                              ${app.status === status ? "selected" : ""}>
                              ${status}
                            </option>
                          `).join("")}
                        </select>
                      </td>
                    </tr>
                  `).join("")
                  : `<tr><td colspan="6">No student applications found.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      `;
    }

  } catch (error) {
    console.error("Admin Dashboard Error:", error);
    ptToast(
      error.message || "Unable to load admin dashboard.",
      "error"
    );
  }
}


/* ================= ADMIN PLACEMENT CALENDAR ================= */

let ptCalendarDate = new Date();
let ptCalendarInitialized = false;

function ptEscapeCalendarText(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function ptRenderAdminCalendar() {
  const calendar = document.getElementById("admin-calendar");
  const monthHeading = document.getElementById("calendar-month");

  if (!calendar || !monthHeading) return;

  try {
    const data = await ptApiRequest("/opportunities");
    const opportunities = data.opportunities || [];

    const year = ptCalendarDate.getFullYear();
    const month = ptCalendarDate.getMonth();

    monthHeading.textContent = ptCalendarDate.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric"
    });

    const eventsByDate = {};

    opportunities.forEach(opportunity => {
      const company = ptEscapeCalendarText(opportunity.company);

      if (opportunity.deadline) {
        const date = String(opportunity.deadline).slice(0, 10);
        if (!eventsByDate[date]) eventsByDate[date] = [];

        eventsByDate[date].push({
          label: `${company} - Application Deadline`,
          type: "deadline"
        });
      }

      if (opportunity.driveDate) {
        const date = String(opportunity.driveDate).slice(0, 10);
        if (!eventsByDate[date]) eventsByDate[date] = [];

        eventsByDate[date].push({
          label: `${company} - Placement Drive`,
          type: "drive"
        });
      }
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let html = `
      <style>
        .pt-calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 6px;
        }

        .pt-calendar-weekday {
          text-align: center;
          font-weight: 600;
          padding: 10px 2px;
        }

        .pt-calendar-day {
          min-height: 105px;
          min-width: 0;
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 8px;
          background: #fff;
        }

        .pt-calendar-day-number {
          font-weight: 600;
          margin-bottom: 6px;
        }

        .pt-calendar-event {
          display: block;
          font-size: 11px;
          padding: 4px;
          margin-top: 4px;
          border-radius: 4px;
          overflow-wrap: anywhere;
        }

        .pt-calendar-deadline {
          background: #fff0d5;
          color: #8a5200;
        }

        .pt-calendar-drive {
          background: #dff5e8;
          color: #176b3a;
        }

        @media (max-width: 600px) {
          .pt-calendar-grid { gap: 3px; }
          .pt-calendar-day { min-height: 75px; padding: 4px; }
          .pt-calendar-event { font-size: 9px; padding: 2px; }
        }
      </style>

      <div class="pt-calendar-grid">
        ${weekdays.map(day =>
          `<div class="pt-calendar-weekday">${day}</div>`
        ).join("")}
    `;

    for (let i = 0; i < firstDay; i++) {
      html += `<div></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey =
        `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      const dayEvents = eventsByDate[dateKey] || [];

      html += `
        <div class="pt-calendar-day">
          <div class="pt-calendar-day-number">${day}</div>

          ${dayEvents.map(event => `
            <span class="pt-calendar-event ${
              event.type === "deadline"
                ? "pt-calendar-deadline"
                : "pt-calendar-drive"
            }">
              ${event.label}
            </span>
          `).join("")}
        </div>
      `;
    }

    html += `</div>`;
    calendar.innerHTML = html;

    if (!ptCalendarInitialized) {
      document.getElementById("calendar-prev")?.addEventListener("click", () => {
        ptCalendarDate.setMonth(ptCalendarDate.getMonth() - 1);
        ptRenderAdminCalendar();
      });

      document.getElementById("calendar-next")?.addEventListener("click", () => {
        ptCalendarDate.setMonth(ptCalendarDate.getMonth() + 1);
        ptRenderAdminCalendar();
      });

      ptCalendarInitialized = true;
    }

  } catch (error) {
    console.error("Calendar Loading Error:", error);
    calendar.innerHTML = "<p>Unable to load calendar events.</p>";
  }
}

/* ==========================================================================
   DOM CONTENT LOADED
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {

  /* ---------------- Authentication and Student Profile ---------------- */

  const token = ptGetToken();
  const isStudentDashboard = !!document.getElementById("dash-stats");
  const isAdminDashboard = !!document.getElementById("admin-stats");

  if (isStudentDashboard && token) {
    try {
      const response = await fetch(
        `${PT_API}/students/profile`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.status === 401) {
        sessionStorage.clear();
        window.location.href = "login.html";
        return;
      }

      const data = await response.json();

      if (response.ok) {
        const student = data.student;

        PT.write("pt_profile", {
          fullName: student.name,
          email: student.email,
          college: student.college || "",
          branch: student.branch || "",
          cgpa: student.cgpa ?? "",
          graduationYear: student.graduationYear ?? "",
          phone: student.phone || "",
          skills: student.skills || []
        });

        sessionStorage.setItem("pt_user_name", student.name);
      }

    } catch (error) {
      console.error("Profile loading error:", error);
    }
  }

  if (isAdminDashboard) {
    if (
      !token ||
      sessionStorage.getItem("pt_user_role") !== "admin"
    ) {
      window.location.href = "admin-login.html";
      return;
    }
  }

  /* ---------------- Initial Rendering ---------------- */

  ptRenderStudentDashboard();
  ptRenderInterviewsPage();

if (isAdminDashboard) {
  await ptRenderAdminDashboard();
  await ptRenderAdminCalendar();
}
// Admin application status update
const applicationOverview = document.getElementById(
  "admin-application-overview"
);

if (applicationOverview) {
  applicationOverview.addEventListener("change", async (event) => {
    const select = event.target.closest("[data-application-status]");
    if (!select) return;

    const applicationId = select.dataset.applicationStatus;
    const status = select.value;

    select.disabled = true;

    try {
      await ptApiRequest(`/applications/admin/${applicationId}/status`, {
        method: "PUT",
        body: JSON.stringify({ status })
      });

      ptToast("Application status updated.", "success");
      await ptRenderAdminDashboard();
    } catch (error) {
      ptToast(error.message || "Unable to update status.", "error");
      await ptRenderAdminDashboard();
    }
  });
}
  /* ---------------- Add Event ---------------- */

  const addEventForm = document.getElementById("add-event-form");

  if (addEventForm) {
    addEventForm.addEventListener("submit", e => {
      e.preventDefault();

      const events = PT.read("pt_events", PT_SAMPLE_EVENTS);

      events.unshift({
        id: PT.uid("ev"),
        company: document.getElementById("ev-company").value.trim(),
        type: document.getElementById("ev-type").value,
        date: document.getElementById("ev-date").value,
        time: document.getElementById("ev-time").value,
        notes: document.getElementById("ev-notes").value.trim(),
        status: "Upcoming"
      });

      PT.write("pt_events", events);

      ptToast("Event added.", "success");
      addEventForm.reset();

      document.getElementById("event-modal")
        .classList.remove("open");

      ptRenderInterviewsPage();
    });
  }

/* ---------------- Update Opportunity ---------------- */

const editOppForm = document.getElementById("edit-opportunity-form");

if (editOppForm) {
    editOppForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const id = document.getElementById("edit-opp-id").value;

        const updates = {
            company: document.getElementById("eo-company").value.trim(),
            role: document.getElementById("eo-role").value.trim(),
            type: document.getElementById("eo-type").value,
            location: document.getElementById("eo-location").value.trim(),
            ctc: document.getElementById("eo-ctc").value.trim(),
            minCgpa: document.getElementById("eo-cgpa").value === ""
              ? null
              : Number(document.getElementById("eo-cgpa").value),
            branches: document.getElementById("eo-branches").value
                .split(",").map(v => v.trim()).filter(Boolean),
            skills: document.getElementById("eo-skills").value
                .split(",").map(v => v.trim()).filter(Boolean),
            deadline: document.getElementById("eo-deadline").value || null,
            driveDate: document.getElementById("eo-drive").value || null,
            description: document.getElementById("eo-desc").value.trim(),
            url: document.getElementById("eo-url").value.trim(),
            status: document.getElementById("eo-status").value
        };

        try {
            await ptApiRequest(`/opportunities/${id}`, {
                method: "PUT",
                body: JSON.stringify(updates)
            });

            ptToast("Opportunity updated successfully.", "success");

            editOppForm.reset();
            document.getElementById("edit-opp-modal").classList.remove("open");

            await ptRenderAdminDashboard();
            await ptRenderAdminCalendar();
        } catch (error) {
            console.error("Update Opportunity Error:", error);
            ptToast(error.message || "Unable to update opportunity.", "error");
        }
    });
}
  /* ---------------- Add Opportunity ---------------- */

  const addOppForm = document.getElementById(
    "add-opportunity-form"
  );

  if (addOppForm) {
    addOppForm.addEventListener("submit", async e => {
      e.preventDefault();

      const company = document.getElementById("ao-company").value.trim();
      const role = document.getElementById("ao-role").value.trim();

      if (!company || !role) {
        ptToast("Company and role are required.", "error");
        return;
      }

      const submitButton = addOppForm.querySelector(
        'button[type="submit"]'
      );

      if (submitButton) submitButton.disabled = true;

      try {
        const opportunity = {
          company,
          role,
          type: document.getElementById("ao-type").value,
          location: document.getElementById("ao-location").value.trim(),
          ctc: document.getElementById("ao-ctc").value.trim(),
          minCgpa: Number(document.getElementById("ao-cgpa").value) || 0,
          branches: document.getElementById("ao-branches").value
            .split(",").map(v => v.trim()).filter(Boolean),
          skills: document.getElementById("ao-skills").value
            .split(",").map(v => v.trim()).filter(Boolean),
          deadline: document.getElementById("ao-deadline").value || null,
          driveDate: document.getElementById("ao-drive").value || null,
          description: document.getElementById("ao-desc").value.trim(),
          url: document.getElementById("ao-url").value.trim()
        };

        await ptApiRequest("/opportunities", {
          method: "POST",
          body: JSON.stringify(opportunity)
        });

        ptToast("Opportunity published successfully.", "success");

        addOppForm.reset();

        document.getElementById("add-opp-modal")
          .classList.remove("open");

        await ptRenderAdminDashboard();
        await ptRenderAdminCalendar();

      } catch (error) {
        console.error("Publish Opportunity Error:", error);
        ptToast(error.message || "Unable to publish opportunity.", "error");

      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }


  /* ---------------- Admin Search and Filter ---------------- */

  const adminSearch = document.getElementById("admin-opp-search");
  const adminType = document.getElementById("admin-opp-type");

  if (adminSearch) {
    adminSearch.addEventListener("input", ptRenderAdminDashboard);
  }

  if (adminType) {
    adminType.addEventListener("change", ptRenderAdminDashboard);
  }


  /* ---------------- Delete Opportunity ---------------- */

  const adminOppTable = document.getElementById("admin-opp-tbody");

if (adminOppTable) {
    adminOppTable.addEventListener("click", async event => {

        // Edit opportunity
        const editButton = event.target.closest("[data-admin-edit]");

        if (editButton) {
            const id = editButton.dataset.adminEdit;

            try {
                const data = await ptApiRequest("/opportunities");

                const opportunity = (data.opportunities || [])
                    .find(o => o._id === id);

                if (!opportunity) {
                    ptToast("Opportunity not found.", "error");
                    return;
                }

                ptOpenEditOpportunity(opportunity);

            } catch (error) {
                ptToast(error.message || "Unable to load opportunity.", "error");
            }

            return;
        }

        // Delete opportunity
        const deleteButton = event.target.closest("[data-admin-delete]");

        if (!deleteButton) return;

      if (!confirm("Remove this opportunity?")) return;

      const id = deleteButton.dataset.adminDelete;

      try {
        await ptApiRequest(`/opportunities/${id}`, {
          method: "DELETE"
        });

        ptToast("Opportunity removed successfully.", "success");

        await ptRenderAdminDashboard();
        await ptRenderAdminCalendar();

      } catch (error) {
        console.error("Delete Opportunity Error:", error);
        ptToast(error.message || "Unable to delete opportunity.", "error");
      }
    });
  }

/* ---------------- Edit Opportunity ---------------- */
// Convert date into YYYY-MM-DD format for date inputs
function ptDateForInput(value) {
    if (!value) return "";

    return String(value).slice(0, 10);
}


// Open Edit Opportunity Modal and fill existing details
function ptOpenEditOpportunity(opportunity) {

    document.getElementById("edit-opp-id").value =
        opportunity._id || "";

    document.getElementById("eo-company").value =
        opportunity.company || "";

    document.getElementById("eo-role").value =
        opportunity.role || "";

    document.getElementById("eo-type").value =
        opportunity.type || "Internship";

    document.getElementById("eo-location").value =
        opportunity.location || "";

    document.getElementById("eo-ctc").value =
        opportunity.ctc || "";

    document.getElementById("eo-cgpa").value =
        opportunity.minCgpa ?? "";

    document.getElementById("eo-branches").value =
        (opportunity.branches || []).join(", ");

    document.getElementById("eo-skills").value =
        (opportunity.skills || []).join(", ");

    document.getElementById("eo-deadline").value =
        ptDateForInput(opportunity.deadline);

    document.getElementById("eo-drive").value =
        ptDateForInput(opportunity.driveDate);

    document.getElementById("eo-desc").value =
        opportunity.description || "";

    document.getElementById("eo-url").value =
        opportunity.url || "";

    document.getElementById("eo-status").value =
        opportunity.status || "Active";

    document.getElementById("edit-opp-modal")
        .classList.add("open");
}

  /* ---------------- Export Applications ---------------- */

  const exportButton = document.getElementById(
    "export-applications"
  );

  if (exportButton) {
    exportButton.addEventListener("click", () => {

      const rows = [
        ["Company", "Role", "Type", "Applied Date", "Status", "Deadline"],
        ...PT.getApplications().map(app => [
          app.company,
          app.role,
          app.type,
          app.appliedDate,
          app.status,
          app.deadline
        ])
      ];

      const table = `
        <table>
          <thead>
            <tr>
              ${rows[0].map(h => `<th>${h}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows.slice(1).map(row => `
              <tr>
                ${row.map(value => `
                  <td>${String(value || "")
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")}</td>
                `).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;

      const excelDocument = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            table { border-collapse: collapse; }
            th, td { border: 1px solid #999; padding: 6px; }
            th { font-weight: bold; background: #e9eef5; }
          </style>
        </head>
        <body>${table}</body>
        </html>
      `;

      const link = document.createElement("a");
      const file = new Blob(
        [excelDocument],
        { type: "application/vnd.ms-excel" }
      );

      link.href = URL.createObjectURL(file);
      link.download = "placetrack-applications.xls";
      link.click();

      URL.revokeObjectURL(link.href);
    });
  }

});
