const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

const deployed = JSON.parse(fs.readFileSync(path.join(__dirname,"../../deployed.json")));

function getABI(name) {
  const p = path.join(__dirname,`../../artifacts/contracts/${name}.sol/${name}.json`);
  return JSON.parse(fs.readFileSync(p)).abi;
}

const provider = new ethers.JsonRpcProvider(process.env.HARDHAT_NODE_URL || "http://127.0.0.1:8545");
const wallet   = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);

const contracts = {
  RoleManager:      new ethers.Contract(deployed.RoleManager,      getABI("RoleManager"),      wallet),
  AnnouncementLog:  new ethers.Contract(deployed.AnnouncementLog,  getABI("AnnouncementLog"),  wallet),
  DocumentRegistry: new ethers.Contract(deployed.DocumentRegistry, getABI("DocumentRegistry"), wallet),
  AcknowledgmentLog:new ethers.Contract(deployed.AcknowledgmentLog,getABI("AcknowledgmentLog"),wallet),
};

module.exports = { contracts, provider, wallet, deployed };
