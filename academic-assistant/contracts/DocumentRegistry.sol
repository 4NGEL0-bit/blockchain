// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "@openzeppelin/contracts/access/AccessControl.sol";
contract DocumentRegistry is AccessControl {
    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");
    struct Document {
        uint256 id;
        bytes32 fileHash;
        string  fileName;
        string  group;
        address registrar;
        uint256 timestamp;
    }
    uint256 private _counter;
    mapping(uint256 => Document) private _documents;
    event DocumentRegistered(uint256 indexed id, bytes32 fileHash, string fileName, string group, uint256 timestamp);
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(PROFESSOR_ROLE, msg.sender);
    }
    function grantProfessor(address user) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(PROFESSOR_ROLE, user);
    }
    function register(bytes32 fileHash, string calldata fileName, string calldata group)
        external onlyRole(PROFESSOR_ROLE) returns (uint256) {
        uint256 id = ++_counter;
        _documents[id] = Document(id, fileHash, fileName, group, msg.sender, block.timestamp);
        emit DocumentRegistered(id, fileHash, fileName, group, block.timestamp);
        return id;
    }
    function verifyDocument(uint256 id, bytes32 fileHash) external view returns (bool) {
        return _documents[id].fileHash == fileHash;
    }
    function getDocument(uint256 id) external view returns (Document memory) {
        require(_documents[id].id != 0, "Not found");
        return _documents[id];
    }
    function getCount() external view returns (uint256) { return _counter; }
}
