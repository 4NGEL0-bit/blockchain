// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "@openzeppelin/contracts/access/AccessControl.sol";
contract AnnouncementLog is AccessControl {
    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");
    struct Announcement {
        uint256 id;
        bytes32 contentHash;
        string  category;
        string  group;
        string  content;
        address publisher;
        uint256 timestamp;
    }
    uint256 private _counter;
    mapping(uint256 => Announcement) private _announcements;
    event AnnouncementPublished(uint256 indexed id, address indexed publisher, string group, uint256 timestamp);
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(PROFESSOR_ROLE, msg.sender);
    }
    function grantProfessor(address user) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(PROFESSOR_ROLE, user);
    }
    function publish(bytes32 contentHash, string calldata category, string calldata group, string calldata content)
        external onlyRole(PROFESSOR_ROLE) returns (uint256) {
        uint256 id = ++_counter;
        _announcements[id] = Announcement(id, contentHash, category, group, content, msg.sender, block.timestamp);
        emit AnnouncementPublished(id, msg.sender, group, block.timestamp);
        return id;
    }
    function verify(uint256 id, bytes32 contentHash) external view returns (bool) {
        return _announcements[id].contentHash == contentHash;
    }
    function getAnnouncement(uint256 id) external view returns (Announcement memory) {
        require(_announcements[id].id != 0, "Not found");
        return _announcements[id];
    }
    function getCount() external view returns (uint256) { return _counter; }
}
