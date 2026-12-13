// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "@openzeppelin/contracts/access/AccessControl.sol";
contract RoleManager is AccessControl {
    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");
    bytes32 public constant STUDENT_ROLE   = keccak256("STUDENT_ROLE");
    mapping(address => string) private _groups;
    event RoleAssigned(address indexed user, string role);
    event GroupAssigned(address indexed user, string group);
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(PROFESSOR_ROLE, msg.sender);
    }
    function assignRole(address user, string calldata role) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (keccak256(bytes(role)) == keccak256("PROFESSOR")) {
            _grantRole(PROFESSOR_ROLE, user);
        } else if (keccak256(bytes(role)) == keccak256("STUDENT")) {
            _grantRole(STUDENT_ROLE, user);
        } else { revert("Unknown role"); }
        emit RoleAssigned(user, role);
    }
    function assignGroup(address user, string calldata group) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _groups[user] = group;
        emit GroupAssigned(user, group);
    }
    function getRole(address user) external view returns (string memory) {
        if (hasRole(DEFAULT_ADMIN_ROLE, user)) return "ADMIN";
        if (hasRole(PROFESSOR_ROLE, user))     return "PROFESSOR";
        if (hasRole(STUDENT_ROLE, user))       return "STUDENT";
        return "NONE";
    }
    function getGroup(address user) external view returns (string memory) {
        return _groups[user];
    }
}
