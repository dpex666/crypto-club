// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract ClubMembership {
    IERC20 public immutable usdc;
    address public owner;
    uint256 public monthlyFee;
    bool public paused;

    mapping(address => bool) public isMember;

    event Joined(address indexed member, uint256 feePaid);
    event Withdrawn(address indexed to, uint256 amount);
    event FeeUpdated(uint256 newFee);
    event Paused(bool status);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    modifier notPaused() {
        require(!paused, "Membership paused");
        _;
    }

    constructor(address _usdc, uint256 _monthlyFee) {
        usdc = IERC20(_usdc);
        owner = msg.sender;
        monthlyFee = _monthlyFee;
    }

    function join() external notPaused {
        require(!isMember[msg.sender], "Already a member");

        bool success = usdc.transferFrom(
            msg.sender,
            address(this),
            monthlyFee
        );
        require(success, "USDC transfer failed");

        isMember[msg.sender] = true;

        emit Joined(msg.sender, monthlyFee);
    }

    function withdraw(address to, uint256 amount) external onlyOwner {
        bool success = usdc.transfer(to, amount);
        require(success, "Withdraw failed");

        emit Withdrawn(to, amount);
    }

    function setMonthlyFee(uint256 newFee) external onlyOwner {
        monthlyFee = newFee;
        emit FeeUpdated(newFee);
    }

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit Paused(_paused);
    }

    // ---- Read helpers ----

    function contractBalance() external view returns (uint256) {
        return usdc.balanceOf(address(this));
    }
}
