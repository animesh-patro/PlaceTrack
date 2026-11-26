
/* ==========================================================================
   PlaceTrack — opportunities.js
   MongoDB-connected opportunities, search, filters, Save and Apply.
   ========================================================================== */

const PT_OPP_API = "https://placetrack-backend-8v0l.onrender.com/api";

let ptDatabaseOpportunities = [];
let ptAppliedOpportunityIds = new Set();

/* ---------------- API Helper ---------------- */

async function ptOpportunityRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem("pt_token");

  if (!token) {
    window.location.href = "login.html";
    throw new Error("Please login first.");
  }

  const response = await fetch(`${PT_OPP_API}${endpoint}`, {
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

/* ---------------- Load Student Applications ---------------- */

async function ptLoadAppliedOpportunities() {
  const data = await ptOpportunityRequest("/applications");

  ptAppliedOpportunityIds = new Set(
    (data.applications || [])
      .map(app => {
        const opportunityId = app.opportunity?._id || app.opportunity;
        return opportunityId ? String(opportunityId) : null;
      })
      .filter(Boolean)
  );
}

/* ---------------- Load Opportunities ---------------- */

async function ptLoadOpportunities() {
  const grid = document.getElementById("opportunities-grid");

  if (!grid) return;

  const token = sessionStorage.getItem("pt_token");

  if (!token || sessionStorage.getItem("pt_user_role") !== "student") {
    window.location.href = "login.html";
    return;
  }

  grid.innerHTML = `
    <div class="empty-state">
      <p>Loading opportunities...</p>
    </div>
  `;

  try {
    // Load opportunities and existing applications
    const [data] = await Promise.all([
      ptOpportunityRequest("/opportunities"),
      ptLoadAppliedOpportunities()
    ]);

    ptDatabaseOpportunities = (data.opportunities || []).map(opp => ({
      ...opp,
      id: opp._id,
      logo: (opp.company || "PT").slice(0, 2).toUpperCase(),
      branches: opp.branches || [],
      skills: opp.skills || [],
      ctc: opp.ctc || "Not specified",
      location: opp.location || "Not specified",
      minCgpa: opp.minCgpa ?? 0
    }));

    ptRenderOpportunities();

  } catch (error) {
    console.error("Load Opportunities Error:", error);

    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="ic">⚠️</div>
        <p>${error.message || "Unable to load opportunities."}</p>
      </div>
    `;
  }
}

/* ---------------- Render Opportunity Card ---------------- */

function ptRenderOpportunityCard(opp, savedIds) {
  const isSaved = savedIds.includes(opp.id);
  const isApplied = ptAppliedOpportunityIds.has(String(opp.id));

  const profile = PT.getProfile();
  const matchScore = ptOpportunityMatchScore(opp, profile);

  return `
    <div class="opp-card" data-id="${opp.id}">
      <div class="opp-card-head">
        <div class="flex items-center gap-12">
          <div class="opp-co-logo">${opp.logo}</div>
          <div>
            <div class="opp-title">${opp.company}</div>
            <div class="opp-role">${opp.role}</div>
          </div>
        </div>

        <span class="badge badge-applied">
          ${matchScore ? `${matchScore}% match` : opp.type}
        </span>
      </div>

      <div class="opp-meta">
        <span>📍 ${opp.location}</span>
        <span>💰 ${opp.ctc}</span>
        <span>🎓 Min CGPA ${opp.minCgpa}</span>
      </div>

      <div class="opp-details-list">
        <div>
          <b>Eligible branches:</b>
          ${opp.branches.join(", ") || "All branches"}
        </div>

        <div>
          <b>Skills:</b>
          ${opp.skills.join(", ") || "Not specified"}
        </div>

        <div>
          <b>Drive date:</b>
          ${opp.driveDate ? PT.formatDate(opp.driveDate) : "Not specified"}
        </div>
      </div>

      <div class="opp-deadline">
        ${opp.deadline
          ? `Apply before ${PT.formatDate(opp.deadline)}`
          : "No deadline specified"}
      </div>

      <div class="opp-actions">
        <button class="btn btn-outline btn-sm" data-view="${opp.id}">
          View Details
        </button>

        <button class="btn btn-ghost btn-sm" data-save="${opp.id}">
          ${isSaved ? "★ Saved" : "☆ Save"}
        </button>

        <button
          class="btn ${isApplied ? "btn-outline" : "btn-accent"} btn-sm"
          data-apply="${opp.id}"
          ${isApplied ? "disabled" : ""}
        >
          ${isApplied ? "✓ Applied" : "Apply Now"}
        </button>
      </div>
    </div>
  `;
}

/* ---------------- Filters ---------------- */

function ptGetOpportunityFilters() {
  return {
    search: (document.getElementById("opp-search")?.value || "")
      .toLowerCase().trim(),

    type: document.getElementById("filter-type")?.value || "",

    location: document.getElementById("filter-location")?.value || "",

    branch: document.getElementById("filter-branch")?.value || ""
  };
}

function ptFilterOpportunities() {
  const f = ptGetOpportunityFilters();

  return ptDatabaseOpportunities.filter(opp => {
    const matchesSearch =
      !f.search ||
      opp.company.toLowerCase().includes(f.search) ||
      opp.role.toLowerCase().includes(f.search) ||
      opp.skills.join(" ").toLowerCase().includes(f.search);

    const matchesType = !f.type || opp.type === f.type;

    const matchesLocation =
      !f.location || opp.location === f.location;

    const matchesBranch =
      !f.branch ||
      opp.branches.length === 0 ||
      opp.branches.includes(f.branch);

    return (
      matchesSearch &&
      matchesType &&
      matchesLocation &&
      matchesBranch
    );
  });
}

/* ---------------- Render Opportunities ---------------- */

function ptRenderOpportunities() {
  const grid = document.getElementById("opportunities-grid");

  if (!grid) return;

  const savedIds = PT.getSavedOpportunityIds();

  const results = ptFilterOpportunities().sort(
    (a, b) =>
      ptOpportunityMatchScore(b, PT.getProfile()) -
      ptOpportunityMatchScore(a, PT.getProfile())
  );

  const countEl = document.getElementById("opp-result-count");

  if (countEl) {
    countEl.textContent =
      `${results.length} opportunit${results.length === 1 ? "y" : "ies"} found`;
  }

  if (!results.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="ic">🔍</div>
        <p>No opportunities match your filters. Try widening your search.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = results
    .map(opp => ptRenderOpportunityCard(opp, savedIds))
    .join("");
}

/* ---------------- Save Opportunity ---------------- */

function ptToggleSavedOpportunity(opp) {
  let savedIds = PT.getSavedOpportunityIds();

  if (savedIds.includes(opp.id)) {
    savedIds = savedIds.filter(id => id !== opp.id);
    ptToast(`Removed ${opp.company} from saved.`);
  } else {
    savedIds.push(opp.id);
    ptToast(`${opp.company} saved to your list.`, "success");
  }

  PT.saveSavedOpportunityIds(savedIds);
  ptRenderOpportunities();
}

/* ---------------- Apply for Opportunity ---------------- */

async function ptApplyForOpportunity(opp) {
  try {
    // Check existing applications again before submitting
    const data = await ptOpportunityRequest("/applications");

    const existing = (data.applications || []).find(app => {
      const existingOpportunityId =
        app.opportunity?._id || app.opportunity;

      return String(existingOpportunityId || "") === String(opp.id);
    });

    if (existing) {
      ptAppliedOpportunityIds.add(String(opp.id));
      ptRenderOpportunities();

      ptToast("You have already applied for this opportunity.", "error");
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    await ptOpportunityRequest("/applications", {
      method: "POST",
      body: JSON.stringify({
        opportunity: opp.id,
        company: opp.company,
        role: opp.role,
        type: opp.type,
        location: opp.location,
        appliedDate: today,
        deadline: opp.deadline || null,
        url: opp.url || "",
        stipend: opp.ctc || "",
        notes: `Applied through PlaceTrack opportunity: ${opp.company}`
      })
    });

    // Immediately mark this opportunity as applied
    ptAppliedOpportunityIds.add(String(opp.id));

    // Update the button on the page
    ptRenderOpportunities();

    ptToast(
      `Application submitted for ${opp.company} — ${opp.role}.`,
      "success"
    );

  } catch (error) {
    console.error("Apply Error:", error);
    ptToast(error.message || "Unable to submit application.", "error");
  }
}

/* ---------------- View Opportunity Details ---------------- */

function ptViewOpportunity(opp) {
  const modal = document.getElementById("opp-modal");

  if (!modal || !opp) return;

  document.getElementById("opp-modal-title").textContent =
    `${opp.role} — ${opp.company}`;

  document.getElementById("opp-modal-body").innerHTML = `
    <p class="text-muted">
      ${opp.description || "No description provided."}
    </p>

    <div class="info-grid" style="margin-top:16px;">
      <div class="info-item">
        <div class="lbl">Location</div>
        <div class="val">${opp.location}</div>
      </div>

      <div class="info-item">
        <div class="lbl">CTC / Stipend</div>
        <div class="val">${opp.ctc}</div>
      </div>

      <div class="info-item">
        <div class="lbl">Minimum CGPA</div>
        <div class="val">${opp.minCgpa}</div>
      </div>

      <div class="info-item">
        <div class="lbl">Job Type</div>
        <div class="val">${opp.type}</div>
      </div>

      <div class="info-item">
        <div class="lbl">Deadline</div>
        <div class="val">
          ${opp.deadline ? PT.formatDate(opp.deadline) : "Not specified"}
        </div>
      </div>

      <div class="info-item">
        <div class="lbl">Drive Date</div>
        <div class="val">
          ${opp.driveDate ? PT.formatDate(opp.driveDate) : "Not specified"}
        </div>
      </div>
    </div>

    <div style="margin-top:16px;">
      <div class="lbl">Eligible branches</div>
      <div class="skill-tags">
        ${opp.branches.length
          ? opp.branches.map(b => `<span class="skill-tag">${b}</span>`).join("")
          : "All branches"}
      </div>
    </div>

    <div style="margin-top:14px;">
      <div class="lbl">Required skills</div>
      <div class="skill-tags">
        ${opp.skills.length
          ? opp.skills.map(s => `<span class="skill-tag">${s}</span>`).join("")
          : "Not specified"}
      </div>
    </div>

    ${opp.url ? `
      <div style="margin-top:14px;">
        <a href="${opp.url}" target="_blank" rel="noopener noreferrer">
          Company application link
        </a>
      </div>
    ` : ""}
  `;

  modal.classList.add("open");
}

/* ---------------- Page Initialization ---------------- */

document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("opportunities-grid");

  if (!grid) return;

  ptLoadOpportunities();

  [
    "opp-search",
    "filter-type",
    "filter-location",
    "filter-branch"
  ].forEach(id => {
    const element = document.getElementById(id);

    if (element) {
      element.addEventListener("input", ptRenderOpportunities);
      element.addEventListener("change", ptRenderOpportunities);
    }
  });

  const clearBtn = document.getElementById("clear-filters");

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      ["opp-search", "filter-type", "filter-location", "filter-branch"]
        .forEach(id => {
          const element = document.getElementById(id);
          if (element) element.value = "";
        });

      ptRenderOpportunities();
    });
  }

  grid.addEventListener("click", async event => {
    const saveBtn = event.target.closest("[data-save]");
    const applyBtn = event.target.closest("[data-apply]");
    const viewBtn = event.target.closest("[data-view]");

    if (saveBtn) {
      const opp = ptDatabaseOpportunities.find(
        o => o.id === saveBtn.dataset.save
      );

      if (opp) ptToggleSavedOpportunity(opp);
    }

    if (applyBtn) {
      const opp = ptDatabaseOpportunities.find(
        o => o.id === applyBtn.dataset.apply
      );

      if (opp && !ptAppliedOpportunityIds.has(String(opp.id))) {
        applyBtn.disabled = true;
        applyBtn.textContent = "Applying...";

        await ptApplyForOpportunity(opp);
      }
    }

    if (viewBtn) {
      const opp = ptDatabaseOpportunities.find(
        o => o.id === viewBtn.dataset.view
      );

      if (opp) ptViewOpportunity(opp);
    }
  });
});
