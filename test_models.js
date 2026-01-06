const https = require('https');

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.error("GEMINI_API_KEY is missing!");
    process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

https.get(url, (res) => {
    let data = '';

    res.on('data', (chunk) => {
        data += chunk;
    });

    res.on('end', () => {
        try {
            const jsonData = JSON.parse(data);
            console.log("Available Models:", JSON.stringify(jsonData, null, 2));
        } catch (e) {
            console.error("Error parsing JSON:", e.message);
            console.log("Raw response:", data);
        }
    });

}).on("error", (err) => {
    console.error("Error: " + err.message);
});
