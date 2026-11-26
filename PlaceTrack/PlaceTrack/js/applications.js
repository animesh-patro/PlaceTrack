
/* PlaceTrack — MongoDB Applications */

const API_URL = "https://placetrack-backend-8v0l.onrender.com/api/applications";

const PT_STATUS_ORDER = [
  "Saved",
  "Applied",
  "Assessment",
  "Technical Interview",
  "HR Interview",
  "Selected"
];

let applications = [];

function getToken() {
  return sessionStorage.getItem("pt_token");
}

async function apiRequest(url, options = {}) {
  const token = getToken();

  if (!token) {
    window.location.href = "login.html";
    throw new Error("Please login first.");
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers
    }
  });

  const data = await response.json();

  if (response.status === 401) {
    sessionStorage.removeItem("pt_token");
    window.location.href = "login.html";
    throw new Error("Session expired. Please login again.");
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

function normalizeApplication(app) {
  return {
    ...app,
    id: app._id,
    appliedDate: app.appliedDate
      ? String(app.appliedDate).slice(0, 10)
      : "",
    deadline: app.deadline
      ? String(app.deadline).slice(0, 10)
      : ""
  };
}

async function loadApplications() {
  try {
    const data = await apiRequest(API_URL);

    applications = (data.applications || []).map(
      normalizeApplication
    );

    ptRenderApplicationsTable();
  } catch (error) {
    console.error(error);

    if (getToken()) {
      ptToast(error.message, "error");
    }
  }
}

function ptRenderApplicationsTable() {
  const tbody = document.getElementById("applications-tbody");
  if (!tbody) return;

  const search = (
    document.getElementById("app-search")?.value || ""
  ).toLowerCase().trim();

  const statusFilter =
    document.getElementById("app-status-filter")?.value || "";

  const filtered = applications.filter((app) => {
    const matchesSearch =
      (app.company || "").toLowerCase().includes(search) ||
      (app.role || "").toLowerCase().includes(search);

    const matchesStatus =
      !statusFilter || app.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const emptyState = document.getElementById("applications-empty");
  const tableWrap = document.getElementById("applications-table-wrap");

  if (filtered.length === 0) {
    if (tableWrap) tableWrap.style.display = "none";
    if (emptyState) emptyState.style.display = "block";
    return;
  }

  if (tableWrap) tableWrap.style.display = "block";
  if (emptyState) emptyState.style.display = "none";

  tbody.innerHTML = filtered.map((app) => `
    <tr data-id="${app.id}">
      <td><b>${app.company || "—"}</b></td>
      <td>${app.role || "—"}</td>
      <td>${app.type || "—"}</td>
      <td>${PT.formatDate(app.appliedDate)}</td>
      <td>
        <span class="badge ${PT.badgeClass(app.status)}">
          ${app.status || "Applied"}
        </span>
      </td>
      <td>
        <div class="row-actions">
          <button
            class="icon-btn"
            title="View"
            data-view="${app.id}"
          >👁</button>

          <button
            class="icon-btn danger"
            title="Delete"
            data-delete="${app.id}"
          >🗑</button>
        </div>
      </td>
    </tr>
  `).join("");
}

document.addEventListener("DOMContentLoaded", async () => {
  const tbody = document.getElementById("applications-tbody");

  if (tbody) {
    await loadApplications();

    ["app-search", "app-status-filter"].forEach((id) => {
      const element = document.getElementById(id);

      if (element) {
        element.addEventListener(
          "input",
          ptRenderApplicationsTable
        );
      }
    });

    tbody.addEventListener("click", async (event) => {
      const viewBtn = event.target.closest("[data-view]");
      const deleteBtn = event.target.closest("[data-delete]");

      // View application details
      if (viewBtn) {
        const app = applications.find(
          (item) => item.id === viewBtn.dataset.view
        );

        const modal = document.getElementById("app-modal");

        if (modal && app) {
          document.getElementById("app-modal-title").textContent =
            `${app.role} — ${app.company}`;

          const currentIndex = PT_STATUS_ORDER.indexOf(app.status);

          const timeline = PT_STATUS_ORDER.map((status, index) =>
            `<span class="badge ${
              currentIndex >= 0 && index <= currentIndex
                ? "badge-selected"
                : "badge-applied"
            }">${status}</span>`
          ).join(" → ");

          document.getElementById("app-modal-body").innerHTML = `
            <div class="info-grid">
              <div class="info-item">
                <div class="lbl">Status</div>
                <div class="val">${app.status || "Applied"}</div>
              </div>

              <div class="info-item">
                <div class="lbl">Job Type</div>
                <div class="val">${app.type || "—"}</div>
              </div>

              <div class="info-item">
                <div class="lbl">Location</div>
                <div class="val">${app.location || "—"}</div>
              </div>

              <div class="info-item">
                <div class="lbl">Applied Date</div>
                <div class="val">${PT.formatDate(app.appliedDate)}</div>
              </div>

              <div class="info-item">
                <div class="lbl">Deadline</div>
                <div class="val">${PT.formatDate(app.deadline)}</div>
              </div>

              <div class="info-item">
                <div class="lbl">Salary / Stipend</div>
                <div class="val">${app.stipend || "—"}</div>
              </div>

              <div class="info-item">
                <div class="lbl">Job URL</div>
                <div class="val">${app.url || "—"}</div>
              </div>
            </div>

            <div style="margin-top:16px;">
              <div class="lbl">Application progress</div>
              <div class="event-tags">${timeline}</div>
            </div>

            <div style="margin-top:16px;">
              <div class="lbl">Notes</div>
              <p>${app.notes || "No notes added."}</p>
            </div>
          `;

          modal.classList.add("open");
        }
      }

      // Delete application
      if (deleteBtn) {
        const id = deleteBtn.dataset.delete;

        if (confirm("Delete this application? This cannot be undone.")) {
          try {
            await apiRequest(`${API_URL}/${id}`, {
              method: "DELETE"
            });

            applications = applications.filter(
              (app) => app.id !== id
            );

            ptToast("Application deleted.", "success");
            ptRenderApplicationsTable();
          } catch (error) {
            ptToast(error.message, "error");
          }
        }
      }
    });
  }

  // Disable the old manual Add/Edit Application page
  const addForm = document.getElementById("add-application-form");

  if (addForm) {
    window.location.replace("applications.html");
  }
});
