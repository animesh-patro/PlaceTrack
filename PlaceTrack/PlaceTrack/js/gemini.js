
/* PlaceTrack AI Assistant - Backend Integration */

const PT_AI_URL = "https://placetrack-backend-8v0l.onrender.com/api/ai/chat";

function ptEscape(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML.replace(/\n/g, "<br>");
}

// Get student profile information
function ptProfileContext() {
    const profile = PT.getProfile() || {};

    const skills = Array.isArray(profile.skills)
        ? profile.skills.join(", ")
        : (profile.skills || "Not provided");

    return `Student name: ${profile.fullName || "Not provided"}
College: ${profile.college || "Not provided"}
Branch: ${profile.branch || "Not provided"}
CGPA: ${profile.cgpa || "Not provided"}
Skills: ${skills}
Preferred role: ${profile.preferredRole || "Not provided"}
Preferred location: ${profile.preferredLocation || "Not provided"}`;
}

// Display messages
function ptAddChat(role, text) {
    const wrap = document.getElementById("chat-messages");
    if (!wrap) return;

    const row = document.createElement("div");
    row.className = `chat-message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "chat-avatar";
    avatar.textContent = role === "user" ? "You" : "AI";

    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    bubble.innerHTML = ptEscape(text);

    row.appendChild(avatar);
    row.appendChild(bubble);

    wrap.appendChild(row);
    wrap.scrollTop = wrap.scrollHeight;
}

// Update connection status
function ptSetStatus(connected, label) {
    const status = document.getElementById("ai-status");

    if (!status) return;

    status.textContent = label || (connected ? "Connected" : "Not connected");

    status.className = `badge ${
        connected ? "badge-selected" : "badge-rejected"
    }`;
}

// Get authenticated student token
function ptGetToken() {
    return sessionStorage.getItem("pt_token") || "";
}

// Send message to PlaceTrack backend
async function ptCallGemini(prompt) {
    const token = ptGetToken();

    if (!token) {
        throw new Error("Please login to use PlaceTrack AI.");
    }

    const profileContext = ptProfileContext();

    const message = `
Student profile:
${profileContext}

Student question:
${prompt}
`;

    const response = await fetch(PT_AI_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            message: message
        })
    });

    const data = await response.json();

    if (response.status === 401) {
        throw new Error("Your login session has expired. Please login again.");
    }

    if (!response.ok) {
        throw new Error(
            data.message || "AI Assistant is temporarily unavailable."
        );
    }

    return data.reply || "I couldn't generate a response. Please try again.";
}

// Render student profile summary
function ptRenderProfileSummary() {
    const element = document.getElementById("ai-profile-summary");

    if (!element) return;

    const profile = PT.getProfile() || {};

    const skills = Array.isArray(profile.skills)
        ? profile.skills.join(", ")
        : profile.skills;

    element.textContent =
        `${profile.fullName || "Student"} · ` +
        `${profile.branch || "Branch not set"} · ` +
        `CGPA ${profile.cgpa || "—"} · ` +
        `Skills: ${skills || "Not added"}`;
}

// Initialize chatbot
document.addEventListener("DOMContentLoaded", () => {

    ptRenderProfileSummary();

    const token = ptGetToken();

    ptSetStatus(!!token, token ? "Ready" : "Login required");

    // Quick prompts
    document.querySelectorAll("[data-prompt]").forEach(button => {
        button.addEventListener("click", () => {
            const input = document.getElementById("ai-input");

            if (!input) return;

            input.value = button.dataset.prompt;
            input.focus();
        });
    });

    // Chat form
    const form = document.getElementById("ai-form");

    form?.addEventListener("submit", async event => {
        event.preventDefault();

        const input = document.getElementById("ai-input");
        const button = document.getElementById("ai-send");

        const prompt = input.value.trim();

        if (!prompt) return;

        ptAddChat("user", prompt);

        input.value = "";
        input.disabled = true;

        button.disabled = true;
        button.textContent = "Thinking...";

        try {
            const answer = await ptCallGemini(prompt);

            ptAddChat("bot", answer);
            ptSetStatus(true, "Connected");

        } catch (error) {
            ptAddChat("bot", `⚠ ${error.message}`);

            if (error.message.includes("login")) {
                ptSetStatus(false, "Login required");
            } else {
                ptSetStatus(false, "Connection issue");
            }

        } finally {
            input.disabled = false;
            button.disabled = false;
            button.textContent = "Send";
            input.focus();
        }
    });

});
