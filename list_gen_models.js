const https = require('https');

const apiKey = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

https.get(url, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.error) {
                console.error("API Error:", json.error);
                return;
            }

            const contentModels = (json.models || [])
                .filter(m => m.supportedGenerationMethods.includes("generateContent"))
                .map(m => m.name);

            console.log("Models supporting generateContent:");
            console.log(contentModels.join("\n"));

        } catch (e) {
            console.error(e);
        }
    });
});
