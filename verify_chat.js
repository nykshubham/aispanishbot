const { GoogleGenerativeAI } = require("@google/generative-ai");

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    console.error("No API KEY");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

async function run() {
    try {
        console.log("Starting chat with gemini-2.0-flash...");
        const chat = model.startChat({
            history: [
                { role: "user", parts: [{ text: "Act like a friend." }] },
                { role: "model", parts: [{ text: "Okay, I'm your friend." }] }
            ]
        });
        const result = await chat.sendMessage("Hello!");
        console.log("Response:", result.response.text());
    } catch (e) {
        console.error("Error:", e.message);
        if (e.response) {
            console.error("Detailed error:", JSON.stringify(e.response, null, 2));
        }
    }
}

run();
