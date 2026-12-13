const express = require("express");
const { ethers } = require("ethers");
const { contracts, provider } = require("../services/blockchain.cjs");
const router = express.Router();

router.post("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { studentPrivateKey } = req.body;
    if (!studentPrivateKey)
      return res.status(400).json({ error: "studentPrivateKey required" });

    const studentWallet = new ethers.Wallet(studentPrivateKey, provider);
    const ackWithSigner = contracts.AcknowledgmentLog.connect(studentWallet);
    const tx = await ackWithSigner.acknowledge(id);
    const receipt = await tx.wait();

    res.status(201).json({
      message: `Announcement ${id} acknowledged`,
      student: studentWallet.address,
      txHash: receipt.hash
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/check/:id/:address", async (req, res) => {
  try {
    const { id, address } = req.params;
    const result = await contracts.AcknowledgmentLog.hasAcknowledged(id, address);
    res.json({ announcementId: id, address, acknowledged: result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
