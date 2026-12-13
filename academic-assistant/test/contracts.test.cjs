const { expect } = require("chai");
const hre = require("hardhat");

describe("RoleManager", function () {
  let rm, admin, professor, student;

  beforeEach(async function () {
    [admin, professor, student] = await hre.ethers.getSigners();
    const RM = await hre.ethers.getContractFactory("RoleManager");
    rm = await RM.deploy();
    await rm.waitForDeployment();
  });

  it("deployer is ADMIN", async function () {
    expect(await rm.getRole(admin.address)).to.equal("ADMIN");
  });

  it("admin can assign PROFESSOR role", async function () {
    await rm.assignRole(professor.address, "PROFESSOR");
    expect(await rm.getRole(professor.address)).to.equal("PROFESSOR");
  });

  it("admin can assign STUDENT role", async function () {
    await rm.assignRole(student.address, "STUDENT");
    expect(await rm.getRole(student.address)).to.equal("STUDENT");
  });

  it("non-admin cannot assign role", async function () {
    await expect(
      rm.connect(professor).assignRole(student.address, "STUDENT")
    ).to.be.reverted;
  });

  it("admin can assign group", async function () {
    await rm.assignGroup(student.address, "MF1");
    expect(await rm.getGroup(student.address)).to.equal("MF1");
  });
});

describe("AnnouncementLog", function () {
  let al, admin, student;
  const content = "Exam on Friday";
  const hash = hre.ethers.keccak256(hre.ethers.toUtf8Bytes(content));
  const tamperedHash = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("tampered"));

  beforeEach(async function () {
    [admin, student] = await hre.ethers.getSigners();
    const AL = await hre.ethers.getContractFactory("AnnouncementLog");
    al = await AL.deploy();
    await al.waitForDeployment();
  });

  it("professor can publish announcement", async function () {
    await al.publish(hash, "exam", "MF1", content);
    expect(await al.getCount()).to.equal(1n);
  });

  it("student cannot publish", async function () {
    await expect(
      al.connect(student).publish(hash, "exam", "MF1", content)
    ).to.be.reverted;
  });

  it("verify correct hash returns true", async function () {
    await al.publish(hash, "exam", "MF1", content);
    expect(await al.verify(1n, hash)).to.equal(true);
  });

  it("verify tampered hash returns false", async function () {
    await al.publish(hash, "exam", "MF1", content);
    expect(await al.verify(1n, tamperedHash)).to.equal(false);
  });

  it("emits AnnouncementPublished event", async function () {
    await expect(al.publish(hash, "exam", "MF1", content))
      .to.emit(al, "AnnouncementPublished");
  });
});

describe("DocumentRegistry", function () {
  let dr, admin, student;
  const fileHash = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("file-contents"));
  const tamperedHash = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("tampered"));

  beforeEach(async function () {
    [admin, student] = await hre.ethers.getSigners();
    const DR = await hre.ethers.getContractFactory("DocumentRegistry");
    dr = await DR.deploy();
    await dr.waitForDeployment();
  });

  it("professor can register document", async function () {
    await dr.register(fileHash, "exam.pdf", "MF1");
    expect(await dr.getCount()).to.equal(1n);
  });

  it("student cannot register", async function () {
    await expect(
      dr.connect(student).register(fileHash, "exam.pdf", "MF1")
    ).to.be.reverted;
  });

  it("verifyDocument correct hash returns true", async function () {
    await dr.register(fileHash, "exam.pdf", "MF1");
    expect(await dr.verifyDocument(1n, fileHash)).to.equal(true);
  });

  it("verifyDocument tampered hash returns false", async function () {
    await dr.register(fileHash, "exam.pdf", "MF1");
    expect(await dr.verifyDocument(1n, tamperedHash)).to.equal(false);
  });
});

describe("AcknowledgmentLog", function () {
  let ack, admin, student, stranger;

  beforeEach(async function () {
    [admin, student, stranger] = await hre.ethers.getSigners();
    const ACK = await hre.ethers.getContractFactory("AcknowledgmentLog");
    ack = await ACK.deploy();
    await ack.waitForDeployment();
    await ack.grantStudent(student.address);
  });

  it("student can acknowledge announcement", async function () {
    await ack.connect(student).acknowledge(1n);
    expect(await ack.hasAcknowledged(1n, student.address)).to.equal(true);
  });

  it("non-student cannot acknowledge", async function () {
    await expect(
      ack.connect(stranger).acknowledge(1n)
    ).to.be.reverted;
  });

  it("cannot acknowledge twice", async function () {
    await ack.connect(student).acknowledge(1n);
    await expect(
      ack.connect(student).acknowledge(1n)
    ).to.be.revertedWith("Already acknowledged");
  });

  it("emits Acknowledged event", async function () {
    await expect(ack.connect(student).acknowledge(1n))
      .to.emit(ack, "Acknowledged")
      .withArgs(1n, student.address, await hre.ethers.provider.getBlock("latest").then(b => b.timestamp + 1));
  });

  it("hasAcknowledged returns false before ack", async function () {
    expect(await ack.hasAcknowledged(1n, student.address)).to.equal(false);
  });
});
