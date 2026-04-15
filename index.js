const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const FILE = path.join(__dirname, "visits.json");

// Mutex simple (évite écriture concurrente)
let lock = false;

// Lire compteur
function readCounter() {
  try {
    if (!fs.existsSync(FILE)) {
      fs.writeFileSync(FILE, JSON.stringify({ count: 0 }));
    }
    const data = fs.readFileSync(FILE);
    return JSON.parse(data).count;
  } catch (err) {
    console.error("Erreur lecture JSON:", err);
    return 0;
  }
}

// Écrire compteur
function writeCounter(count) {
  try {
    fs.writeFileSync(FILE, JSON.stringify({ count }, null, 2));
  } catch (err) {
    console.error("Erreur écriture JSON:", err);
  }
}

// Route principale
app.get("/", async (req, res) => {
  while (lock) {
    await new Promise((r) => setTimeout(r, 10));
  }

  lock = true;
  try {
    let count = readCounter();
    count++;
    writeCounter(count);

    const hostname = req.hostname;
    const port = req.socket.localPort;
    const serverIP = req.socket.localAddress;
    const clientIP =
      req.headers["x-forwarded-for"] || req.socket.remoteAddress;

    res.send(`
      <html>
      <head>
        <title>Compteur de visites (Docker) - Mohamed El Haimer</title>
        <style>
          body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }
          h1 { color: #0078d4; }
          h2 { color: #333; }
          h3 { color: #555; }
          hr { border: 1px solid #ddd; }
          p { line-height: 1.6; }
          .counter { font-size: 2em; color: #0078d4; }
          .docker-badge { background: #2496ed; color: white; padding: 5px 10px; border-radius: 5px; display: inline-block; }
        </style>
      </head>
      <body>
        <h1>Application de Mohamed El Haimer <span class="docker-badge">Docker</span></h1>
        <h2>Compteur de visites</h2>
        <p class="counter"><strong>Nombre de visites :</strong> ${count}</p>
        <hr>
        <h3>Informations serveur</h3>
        <p><strong>Hostname :</strong> ${hostname}</p>
        <p><strong>Port :</strong> ${port}</p>
        <p><strong>IP serveur :</strong> ${serverIP}</p>
        <hr>
        <h3>Informations client</h3>
        <p><strong>IP client :</strong> ${clientIP}</p>
        <hr>
        <p><em>Déployé via GitHub Actions + Docker sur Azure Container Registry</em></p>
      </body>
      </html>
    `);
  } finally {
    lock = false;
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

