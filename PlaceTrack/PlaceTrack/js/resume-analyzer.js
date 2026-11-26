
const RESUME_API_URL = "https://placetrack-backend-8v0l.onrender.com/api/resume";
const HISTORY_API_URL = `${RESUME_API_URL}/history`;

document.addEventListener("DOMContentLoaded", () => {
    const fileInput = document.getElementById("resume-file");
    const fileName = document.getElementById("file-name");
    const analyzeBtn = document.getElementById("analyze-btn");
    const statusMessage = document.getElementById("resume-status");
    const resultSection = document.getElementById("resume-result");
    const analysisContent = document.getElementById("analysis-content");

    if (
        !fileInput ||
        !analyzeBtn ||
        !statusMessage ||
        !resultSection ||
        !analysisContent
    ) {
        console.error("Resume Analyzer elements not found.");
        return;
    }

    let currentReportId = null;

    // --------------------------------
    // 1. Add Resume Analyzer styling
    // --------------------------------

    const styles = document.createElement("style");

    styles.textContent = `
        .ra-score-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
            margin: 20px 0;
        }

        .ra-card {
            background: #fff;
            border: 1px solid #e5e7eb;
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 16px;
        }

        .ra-score {
            font-size: 32px;
            font-weight: 700;
            color: #263b80;
            margin-top: 8px;
        }

        .ra-muted {
            color: #6b7280;
            font-size: 13px;
        }

        .ra-list {
            padding-left: 20px;
            line-height: 1.8;
            color: #374151;
        }

        .ra-tag {
            display: inline-block;
            background: #eef2ff;
            color: #3730a3;
            border-radius: 20px;
            padding: 6px 11px;
            margin: 4px;
            font-size: 13px;
        }

        .ra-button {
            border: none;
            border-radius: 8px;
            padding: 9px 14px;
            cursor: pointer;
            margin: 4px;
            font-weight: 600;
        }

        .ra-primary {
            background: #263b80;
            color: white;
        }

        .ra-danger {
            background: #fee2e2;
            color: #991b1b;
        }

        .ra-secondary {
            background: #e5e7eb;
            color: #374151;
        }

        .ra-history-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            flex-wrap: wrap;
        }

        .ra-textarea {
            width: 100%;
            min-height: 120px;
            padding: 12px;
            border: 1px solid #d1d5db;
            border-radius: 8px;
            resize: vertical;
            box-sizing: border-box;
            font: inherit;
            margin: 10px 0 16px;
        }

        .ra-history-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
        }

        @media (max-width: 600px) {
            .ra-score-grid {
                grid-template-columns: 1fr;
            }
        }

        @media print {
            body * {
                visibility: hidden;
            }

            #resume-result,
            #resume-result * {
                visibility: visible;
            }

            #resume-result {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
            }

            .ra-no-print {
                display: none !important;
            }
        }
    `;

    document.head.appendChild(styles);

    // --------------------------------
    // 2. Get authentication token
    // --------------------------------

    function getToken() {
        return sessionStorage.getItem("pt_token");
    }

    // --------------------------------
    // 3. Create Job Description input
    // --------------------------------

    const jobLabel = document.createElement("label");
    jobLabel.textContent = "Job Description (Optional)";
    jobLabel.style.display = "block";
    jobLabel.style.fontWeight = "600";

    const jobInput = document.createElement("textarea");
    jobInput.id = "job-description";
    jobInput.className = "ra-textarea";
    jobInput.placeholder =
        "Paste the job description here to compare your resume with the job requirements...";

    const uploadCard = analyzeBtn.parentElement;

    uploadCard.insertBefore(jobLabel, analyzeBtn);
    uploadCard.insertBefore(jobInput, analyzeBtn);

    // --------------------------------
    // 4. Create History section
    // --------------------------------

    const historySection = document.createElement("section");
    historySection.id = "resume-history";
    historySection.style.marginTop = "30px";

    historySection.innerHTML = `
        <div class="ra-card">
            <h2>Resume Analysis History</h2>
            <p class="ra-muted">
                View your previous resume analysis reports.
            </p>
            <div id="ra-history-list">
                Loading history...
            </div>
        </div>
    `;

    resultSection.insertAdjacentElement("afterend", historySection);

    // --------------------------------
    // 5. Safe element creation helpers
    // --------------------------------

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }

    function addTextCard(parent, heading, content) {
        const card = createElement("div", "ra-card");

        card.appendChild(createElement("h3", "", heading));
        card.appendChild(
            createElement("p", "", content || "No information available.")
        );

        parent.appendChild(card);
    }

    function addListCard(parent, heading, items) {
        const card = createElement("div", "ra-card");

        card.appendChild(createElement("h3", "", heading));

        if (!Array.isArray(items) || items.length === 0) {
            card.appendChild(
                createElement("p", "ra-muted", "No items available.")
            );
        } else {
            const list = createElement("ul", "ra-list");

            items.forEach(item => {
                list.appendChild(createElement("li", "", String(item)));
            });

            card.appendChild(list);
        }

        parent.appendChild(card);
    }

    function addSkillCard(parent, heading, skills) {
        const card = createElement("div", "ra-card");

        card.appendChild(createElement("h3", "", heading));

        if (!Array.isArray(skills) || skills.length === 0) {
            card.appendChild(
                createElement("p", "ra-muted", "No skills available.")
            );
        } else {
            skills.forEach(skill => {
                card.appendChild(
                    createElement("span", "ra-tag", String(skill))
                );
            });
        }

        parent.appendChild(card);
    }

    // --------------------------------
    // 6. Display structured AI report
    // --------------------------------

    function renderAnalysis(analysis, reportId) {
        currentReportId = reportId || null;

        analysisContent.replaceChildren();

        const scoreGrid = createElement("div", "ra-score-grid");

        const overallCard = createElement("div", "ra-card");
        overallCard.appendChild(
            createElement("p", "ra-muted", "Overall Resume Score")
        );
        overallCard.appendChild(
            createElement(
                "div",
                "ra-score",
                `${analysis.overallScore ?? 0}/100`
            )
        );

        const atsCard = createElement("div", "ra-card");
        atsCard.appendChild(
            createElement("p", "ra-muted", "ATS Compatibility Score")
        );
        atsCard.appendChild(
            createElement(
                "div",
                "ra-score",
                `${analysis.atsScore ?? 0}/100`
            )
        );

        scoreGrid.append(overallCard, atsCard);
        analysisContent.appendChild(scoreGrid);

        const jobScore = analysis.jobMatchScore;

        if (jobScore !== null && jobScore !== undefined) {
            const jobCard = createElement("div", "ra-card");
            jobCard.appendChild(
                createElement("h3", "", "Job Match Score")
            );
            jobCard.appendChild(
                createElement("div", "ra-score", `${jobScore}/100`)
            );
            analysisContent.appendChild(jobCard);
        }

        // Skills analysis
        const skills = analysis.skillsAnalysis || {};

        addSkillCard(
            analysisContent,
            "Technical Skills",
            skills.technicalSkills
        );

        addSkillCard(
            analysisContent,
            "Soft Skills",
            skills.softSkills
        );

        addSkillCard(
            analysisContent,
            "Missing Skills",
            skills.missingSkills
        );

        // Job description matching
        const jobMatch = analysis.jobDescriptionMatch || {};

        const matchCard = createElement("div", "ra-card");

        matchCard.appendChild(
            createElement("h3", "", "Job Description Matching")
        );

        matchCard.appendChild(
            createElement("p", "", jobMatch.feedback || "No job matching feedback.")
        );

        analysisContent.appendChild(matchCard);

        addSkillCard(
            analysisContent,
            "Matching Skills",
            jobMatch.matchingSkills
        );

        addSkillCard(
            analysisContent,
            "Missing Job Skills",
            jobMatch.missingSkills
        );

        // Improvement suggestions
        addListCard(
            analysisContent,
            "Top Improvement Suggestions",
            analysis.improvementSuggestions
        );

        // Other feedback
        addTextCard(
            analysisContent,
            "Education Analysis",
            analysis.educationAnalysis
        );

        addTextCard(
            analysisContent,
            "Projects and Experience",
            analysis.projectsAndExperience
        );

        addTextCard(
            analysisContent,
            "Grammar and Formatting",
            analysis.grammarAndFormatting
        );

        addListCard(
            analysisContent,
            "Missing Information",
            analysis.missingInformation
        );

        addTextCard(
            analysisContent,
            "Final Feedback",
            analysis.finalFeedback
        );

        // PDF download button
        const actions = createElement(
            "div",
            "ra-no-print"
        );

        actions.style.margin = "20px 0";

        const downloadButton = createElement(
            "button",
            "ra-button ra-primary",
            "Download PDF Report"
        );

        downloadButton.type = "button";

        downloadButton.addEventListener("click", () => {
            window.print();
        });

        actions.appendChild(downloadButton);
        analysisContent.appendChild(actions);

        resultSection.style.display = "block";

        resultSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    // --------------------------------
    // 7. Load resume history
    // --------------------------------

    async function loadHistory() {
        const historyList = document.getElementById("ra-history-list");
        const token = getToken();

        if (!token) {
            historyList.textContent = "Please log in to view your history.";
            return;
        }

        try {
            const response = await fetch(HISTORY_API_URL, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load history.");
            }

            historyList.replaceChildren();

            if (!data.reports || data.reports.length === 0) {
                historyList.textContent = "No resume analysis history found.";
                return;
            }

            data.reports.forEach(report => {
                const card = createElement("div", "ra-card");
                const row = createElement("div", "ra-history-item");
                const details = createElement("div");

                details.appendChild(
                    createElement("h3", "", report.fileName)
                );

                details.appendChild(
                    createElement(
                        "p",
                        "ra-muted",
                        `Overall: ${report.overallScore}/100 | ATS: ${report.atsScore}/100`
                    )
                );

                details.appendChild(
                    createElement(
                        "p",
                        "ra-muted",
                        new Date(report.createdAt).toLocaleString()
                    )
                );

                const actions = createElement(
                    "div",
                    "ra-history-actions ra-no-print"
                );

                const viewButton = createElement(
                    "button",
                    "ra-button ra-primary",
                    "View"
                );

                viewButton.type = "button";

                viewButton.addEventListener("click", () => {
                    viewReport(report._id);
                });

                const deleteButton = createElement(
                    "button",
                    "ra-button ra-danger",
                    "Delete"
                );

                deleteButton.type = "button";

                deleteButton.addEventListener("click", () => {
                    deleteReport(report._id);
                });

                actions.append(viewButton, deleteButton);
                row.append(details, actions);
                card.appendChild(row);
                historyList.appendChild(card);
            });

        } catch (error) {
            console.error("History Error:", error);
            historyList.textContent = error.message;
        }
    }

    // --------------------------------
    // 8. View one saved report
    // --------------------------------

    async function viewReport(reportId) {
        const token = getToken();

        try {
            const response = await fetch(
                `${HISTORY_API_URL}/${encodeURIComponent(reportId)}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load report.");
            }

            renderAnalysis(data.report.analysis, data.report._id);

            statusMessage.textContent =
                `Viewing report: ${data.report.fileName}`;

        } catch (error) {
            statusMessage.textContent = error.message;
        }
    }

    // --------------------------------
    // 9. Delete one saved report
    // --------------------------------

    async function deleteReport(reportId) {
        if (!confirm("Are you sure you want to delete this resume report?")) {
            return;
        }

        const token = getToken();

        try {
            const response = await fetch(
                `${HISTORY_API_URL}/${encodeURIComponent(reportId)}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete report.");
            }

            if (currentReportId === reportId) {
                currentReportId = null;
                resultSection.style.display = "none";
            }

            statusMessage.textContent = "Resume report deleted successfully.";

            await loadHistory();

        } catch (error) {
            statusMessage.textContent = error.message;
        }
    }

    // --------------------------------
    // 10. Display selected PDF filename
    // --------------------------------

    fileInput.addEventListener("change", () => {
        const file = fileInput.files[0];

        if (!file) {
            fileName.textContent = "Click here to browse your files";
            return;
        }

        fileName.textContent = file.name;
        statusMessage.textContent = "";
    });

    // --------------------------------
    // 11. Analyze uploaded resume
    // --------------------------------

    analyzeBtn.addEventListener("click", async () => {
        const file = fileInput.files[0];

        if (!file) {
            statusMessage.textContent = "Please select your resume PDF.";
            return;
        }

        if (
            file.type !== "application/pdf" ||
            !file.name.toLowerCase().endsWith(".pdf")
        ) {
            statusMessage.textContent = "Only PDF files are allowed.";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            statusMessage.textContent = "Resume must be smaller than 5 MB.";
            return;
        }

        const token = getToken();

        if (!token) {
            statusMessage.textContent =
                "Please log in to use the Resume Analyzer.";
            return;
        }

        const formData = new FormData();

        formData.append("resume", file);

        const jobDescription = jobInput.value.trim();

        if (jobDescription) {
            formData.append("jobDescription", jobDescription);
        }

        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyzing Resume...";

        statusMessage.textContent =
            "PlaceTrack AI is reviewing your resume. Please wait.";

        resultSection.style.display = "none";

        try {
            const response = await fetch(`${RESUME_API_URL}/analyze`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Resume analysis failed.");
            }

            renderAnalysis(data.analysis, data.reportId);

            statusMessage.textContent =
                "Resume analyzed and saved successfully!";

            await loadHistory();

        } catch (error) {
            console.error("Resume Analyzer Error:", error);

            statusMessage.textContent =
                error.message || "Unable to analyze resume. Please try again.";

        } finally {
            analyzeBtn.disabled = false;
            analyzeBtn.textContent = "Analyze Resume";
        }
    });

    // --------------------------------
    // 12. Load history when page opens
    // --------------------------------

    resultSection.style.display = "none";

    loadHistory();
});
