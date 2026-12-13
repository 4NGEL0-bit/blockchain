const express = require("express");
const crypto  = require("crypto");
const { contracts } = require("../services/blockchain.cjs");
const { index }     = require("../services/rag.cjs");
const router = express.Router();

// In-memory cache of announcements for fast retrieval
const cache = [];

router.post("/", async (req, res) => {
  try {
    const { category, group, content } = req.body;
    if (!category || !group || !content)
      return res.status(400).json({ error: "category, group, content required" });

    const contentHash = "0x" + crypto.createHash("sha256").update(content).digest("hex");
    const tx = await contracts.AnnouncementLog.publish(contentHash, category, group, content);
    const receipt = await tx.wait();

    const id = cache.length + 1;
    const announcement = { id, contentHash, category, group, content, timestamp: Date.now() };
    cache.push(announcement);
    index(`${category} ${group} ${content}`, { id, group, type: "announcement" });

    res.status(201).json({ message: "Announcement published", id, txHash: receipt.hash });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/", async (req, res) => {
  const { group } = req.query;
  const filtered = group
    ? cache.filter(a => a.group === "all" || a.group === group)
    : cache;
  res.json(filtered);
});

router.get("/verify/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const ann = cache[id - 1];
    if (!ann) return res.status(404).json({ error: "Not found" });
    const onChain = await contracts.AnnouncementLog.verify(id, ann.contentHash);
    res.json({ id, valid: onChain, contentHash: ann.contentHash });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = { router, cache };
