
const ResumeAnalysis = require("../models/ResumeAnalysis");

const analyzeResume = async (req, res) => {
    try {
        // 1. Check uploaded PDF
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload your resume in PDF format."
            });
        }

        // 2. Validate PDF signature
        if (req.file.buffer.subarray(0, 5).toString() !== "%PDF-") {
            return res.status(400).json({
                success: false,
                message: "Invalid PDF file."
            });
        }

        // 3. Check Gemini API key
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                success: false,
                message: "Gemini API key is not configured."
            });
        }

        // 4. Get optional job description
        const jobDescription = (req.body.jobDescription || "").trim();

        if (jobDescription.length > 10000) {
            return res.status(400).json({
                success: false,
                message: "Job description must be under 10,000 characters."
            });
        }

        // 5. Extract text from PDF
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");

        const pdfData = new Uint8Array(req.file.buffer);

        const pdf = await pdfjs.getDocument({
            data: pdfData
        }).promise;

        let resumeText = "";

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();

            resumeText += content.items
                .map(item => item.str || "")
                .join(" ") + "\n";
        }

        if (!resumeText.trim()) {
            return res.status(400).json({
                success: false,
                message: "Could not read text from this PDF. Please upload a text-based PDF."
            });
        }

        resumeText = resumeText.substring(0, 25000);

        // 6. Initialize Gemini
        const { GoogleGenAI } = await import("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        // 7. Prepare analysis prompt
        const jobSection = jobDescription
            ? `
JOB DESCRIPTION:
${jobDescription}

Also compare the resume with this job description.
Identify matching skills, missing skills and an estimated job match score.
`
            : `
No job description was provided.
Set jobMatchScore to null and jobDescriptionMatch to an appropriate message.
`;

        const prompt = `
You are PlaceTrack AI, an expert resume reviewer.

Analyze this resume for students, freshers and job seekers.

${jobSection}

Return ONLY valid JSON using exactly this structure:

{
  "overallScore": 0,
  "atsScore": 0,
  "jobMatchScore": null,
  "skillsAnalysis": {
    "technicalSkills": [],
    "softSkills": [],
    "missingSkills": []
  },
  "jobDescriptionMatch": {
    "matchingSkills": [],
    "missingSkills": [],
    "feedback": ""
  },
  "improvementSuggestions": [],
  "educationAnalysis": "",
  "projectsAndExperience": "",
  "grammarAndFormatting": "",
  "missingInformation": [],
  "finalFeedback": ""
}

Instructions:
- Scores must be numbers from 0 to 100.
- jobMatchScore must be null if no job description was provided.
- Give practical and beginner-friendly feedback.
- Do not invent qualifications, skills, projects or experience.
- Do not assume the student's academic year or experience level.
- Do not invent numerical achievements or metrics.
- Mention missing skills only when relevant to the target job or resume.
- ATS score is an AI-generated estimate, not an official ATS result.
- Do not repeat personal contact details unnecessarily.
- Keep suggestions specific and useful.
- Return valid JSON only, without Markdown code fences.

RESUME CONTENT:
${resumeText}
`;

        // 8. Generate structured analysis
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        // 9. Parse Gemini response
        let analysis;

        try {
            analysis = JSON.parse(response.text);
        } catch (parseError) {
            console.error("Could not parse Gemini JSON response.");

            return res.status(503).json({
                success: false,
                message: "The AI returned an invalid report. Please try again."
            });
        }

        // 10. Validate and normalize scores
        const normalizeScore = (score) => {
            const number = Number(score);

            if (!Number.isFinite(number)) {
                return 0;
            }

            return Math.max(0, Math.min(100, Math.round(number)));
        };

        analysis.overallScore = normalizeScore(analysis.overallScore);
        analysis.atsScore = normalizeScore(analysis.atsScore);

        analysis.jobMatchScore =
            jobDescription && analysis.jobMatchScore !== null
                ? normalizeScore(analysis.jobMatchScore)
                : null;

        // 11. Save report in MongoDB
        const savedReport = await ResumeAnalysis.create({
            studentId: req.student.id,
            fileName: req.file.originalname,
            overallScore: analysis.overallScore,
            atsScore: analysis.atsScore,
            jobMatchScore: analysis.jobMatchScore,
            analysis,
            jobDescription
        });

        // 12. Return report
        return res.status(200).json({
            success: true,
            message: "Resume analyzed successfully.",
            reportId: savedReport._id,
            fileName: savedReport.fileName,
            createdAt: savedReport.createdAt,
            analysis
        });

    } catch (error) {
        console.error("Resume Analyzer Error:", error.message);

        return res.status(503).json({
            success: false,
            message: "Resume analysis is temporarily unavailable. Please try again."
        });
    }
};

module.exports = { analyzeResume };

