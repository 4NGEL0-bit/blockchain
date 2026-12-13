const hre = require("hardhat");
const fs  = require("fs");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const RoleManager = await hre.ethers.getContractFactory("RoleManager");
  const rm = await RoleManager.deploy();
  await rm.waitForDeployment();
  console.log("RoleManager:      ", await rm.getAddress());

  const AnnouncementLog = await hre.ethers.getContractFactory("AnnouncementLog");
  const al = await AnnouncementLog.deploy();
  await al.waitForDeployment();
  console.log("AnnouncementLog:  ", await al.getAddress());

  const DocumentRegistry = await hre.ethers.getContractFactory("DocumentRegistry");
  const dr = await DocumentRegistry.deploy();
  await dr.waitForDeployment();
  console.log("DocumentRegistry: ", await dr.getAddress());

  const AcknowledgmentLog = await hre.ethers.getContractFactory("AcknowledgmentLog");
  const ack = await AcknowledgmentLog.deploy();
  await ack.waitForDeployment();
  console.log("AcknowledgmentLog:", await ack.getAddress());

  const addresses = {
    RoleManager:      await rm.getAddress(),
    AnnouncementLog:  await al.getAddress(),
    DocumentRegistry: await dr.getAddress(),
    AcknowledgmentLog: await ack.getAddress(),
    deployedAt: new Date().toISOString(),
    deployer: deployer.address
  };

  fs.writeFileSync(
    "./deployed.json",
    JSON.stringify(addresses, null, 2)
  );
  console.log("\nAddresses saved to deployed.json");
}

main().catch(e => { console.error(e); process.exit(1); });
