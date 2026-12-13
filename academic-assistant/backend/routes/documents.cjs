const express = require("express");
const crypto  = require("crypto");
const multer  = require("multer");
const { contracts } = require("../services/blockchain.cjs");
const { index }     = require("../services/rag.cjs");
const router  = express.Router();
const upload  = multer({ storage: multer.memoryStorage() });
const cache   = [];

router.post("/", upload.single("file"), async (req, res) => {
  try {
    const { group } = req.body;
    if (!req.file || !group)
      return res.status(400).json({ error: "file and group required" });

    const fileHash = "0x" + crypto.createHash("sha256").update(req.file.buffer).digest("hex");
    const fileName = req.file.originalname;

    const tx = await contracts.DocumentRegistry.register(fileHash, fileName, group);
    const receipt = await tx.wait();

    const id = cache.length + 1;
    cache.push({ id, fileHash, fileName, group, timestamp: Date.now() });
    index(`${fileName} ${group}`, { id, group, type: "document" });

    res.status(201).json({ message: "Document registered", id, fileHash, txHash: receipt.hash });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/verify/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const doc = cache[id - 1];
    if (!doc) return res.status(404).json({ error: "Not found" });
    const onChain = await contracts.DocumentRegistry.verifyDocument(id, doc.fileHash);
    res.json({ id, valid: onChain, fileName: doc.fileName, fileHash: doc.fileHash });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = { router, cache };
