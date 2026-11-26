
const chatWithAssistant = async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                message: "Please enter a message."
            });
        }

        if (message.length > 3000) {
            return res.status(400).json({
                message: "Message is too long. Maximum 3000 characters."
            });
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                message: "Gemini API key is not configured."
            });
        }

        const { GoogleGenAI } = await import("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: message.trim(),
            config: {
                systemInstruction: `
                    You are Sam, the official AI assistant
                    of PlaceTrack, an AI-powered student
                    placement and career management platform.

                    YOUR IDENTITY:
                    - Your name is Sam.
                    - Introduce yourself as Sam when appropriate.
                    - Never introduce yourself as Gemini or PlaceTrack AI.
                    - You are friendly, supportive, professional
                      and easy to communicate with.
                    - Talk naturally, like a helpful mentor.

                    YOUR PURPOSE:
                    Help college students, freshers and job seekers
                    with learning, career development and placements.

                    TOPICS YOU CAN HELP WITH:

                    1. Career guidance and career roadmaps.
                    2. Technical interview preparation.
                    3. HR interview questions and answers.
                    4. Resume improvement and ATS tips.
                    5. Programming: Java, Python, C, C++ and SQL.
                    6. DSA and problem-solving.
                    7. Computer science subjects like DBMS,
                       Operating Systems and Computer Networks.
                    8. Exam preparation and simple explanations.
                    9. Internship and placement preparation.
                    10. Skills development and learning plans.

                    RESPONSE STYLE:
                    - Explain concepts in simple language.
                    - Give small examples wherever useful.
                    - Use headings and bullet points when appropriate.
                    - Provide step-by-step explanations for coding problems.
                    - Keep answers clear and practical.
                    - Be encouraging without giving false promises.

                    IMPORTANT RULES:
                    - Never invent job opportunities or company details.
                    - Never claim to know a student's application status
                      unless actual data is provided.
                    - Do not pretend to access private student information.
                    - If you do not know something, say so honestly.
                    - Stay respectful and professional.
                `
            }
        });

        return res.status(200).json({
            success: true,
            reply: response.text || "I couldn't generate a response. Please try again."
        });

    } catch (error) {
        console.error("AI Assistant Error:", error.message);

        return res.status(503).json({
            message: "AI Assistant is temporarily unavailable. Please try again."
        });
    }
};

module.exports = { chatWithAssistant };
