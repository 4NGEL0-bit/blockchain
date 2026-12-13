// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "@openzeppelin/contracts/access/AccessControl.sol";
contract AcknowledgmentLog is AccessControl {
    bytes32 public constant STUDENT_ROLE = keccak256("STUDENT_ROLE");
    struct Acknowledgment {
        uint256 announcementId;
        address student;
        uint256 timestamp;
    }
    mapping(uint256 => mapping(address => bool)) private _acknowledged;
    Acknowledgment[] private _log;
    event Acknowledged(uint256 indexed announcementId, address indexed student, uint256 timestamp);
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(STUDENT_ROLE, msg.sender);
    }
    function grantStudent(address user) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(STUDENT_ROLE, user);
    }
    function acknowledge(uint256 announcementId) external onlyRole(STUDENT_ROLE) {
        require(!_acknowledged[announcementId][msg.sender], "Already acknowledged");
        _acknowledged[announcementId][msg.sender] = true;
        _log.push(Acknowledgment(announcementId, msg.sender, block.timestamp));
        emit Acknowledged(announcementId, msg.sender, block.timestamp);
    }
    function hasAcknowledged(uint256 announcementId, address student) external view returns (bool) {
        return _acknowledged[announcementId][student];
    }
    function getLog() external view returns (Acknowledgment[] memory) { return _log; }
}
