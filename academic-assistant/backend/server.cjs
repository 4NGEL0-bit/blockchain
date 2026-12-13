require("dotenv").config({ path: require("path").join(__dirname,"../.env") });
const express  = require("express");
const cors     = require("cors");
const path     = require("path");

const { router: announcementsRouter } = require("./routes/announcements.cjs");
const { router: documentsRouter }     = require("./routes/documents.cjs");
const chatRouter                      = require("./routes/chat.cjs");
const acknowledgeRouter               = require("./routes/acknowledge.cjs");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/announcements", announcementsRouter);
app.use("/api/documents",     documentsRouter);
app.use("/api/chat",          chatRouter);
app.use("/api/acknowledge",   acknowledgeRouter);

app.get("/api/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

app.use(express.static(path.join(__dirname,"../public")));

app.use((req, res) => res.sendFile(path.join(__dirname,"../public/index.html")));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Academic Assistant running on http://localhost:${PORT}`));
