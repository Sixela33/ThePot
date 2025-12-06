// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
    Game summary (trimmed): Players buy keys, extend timer, contribute to pot.
    When timer expires, last buyer wins. Fees (per spec): 75% winner, 10% dividends,
    5% team, 5% referral (TODO), 5% seed to next round.
*/

contract ThePot is Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;
    // ---------- Types ----------
    enum RoundStatus { Active, Finished, Cancelled }

    struct Round {
        uint256 pot;           // total ETH contributed this round
        uint256 keysUsed;      // total keys sold
        uint256 price;         // current key price
        uint256 startTime;     // round start
        uint256 endTime;       // round end
        address winner;        // winner at close
        address lastBuyer;     // last buyer of the round
        RoundStatus status;    // status
        uint256 startBlock;    // round start block
    }

    struct Dividends {
        uint256 playerDividends;
        uint256 referralDividends;
        uint256 winDividends;
    }

    struct Player {
        address player;
        uint256 winCount;
        uint256 lastWinTimestamp;
        uint256 lastWinRound;
        Dividends allEarnings;
    }

    // ---------- Token ----------
    IERC20 public immutable TOKEN;            // ERC20 used for payments (e.g., USDC)

    // ---------- Constants ----------
    // USDC has 6 decimals on most chains; set initial price to 0.1 USDC (1e5)
    uint256 public INITIAL_KEY_PRICE = 200_000;
    uint256 public PRICE_INCREASE_PERCENTAGE = 5;
    uint256 public TIME_PER_KEY = 30 seconds;
    uint256 public MAX_TIME = 12 hours;
    uint256 public INITIAL_ROUND_TIME = 6 hours;

    // Note: Keep these constants aligned with spec and ensure they sum to 100.
    uint32 public constant TEAM_FEE = 5;        // Team fee is used to pay the team
    uint32 public constant REFERRAL_FEE = 5;    // Referral fee is used to pay the referrer
    uint32 public constant SEED_FEE = 5;        // Seed is used to start the next round
    uint32 public constant DIVIDENDS_FEE = 10;  // Dividends are distributed to all players that participated in the round
    uint32 public constant POT_FEE = 75;        // Pot fee is used to pay the winner

    // ---------- Storage ----------
    uint256 public currentRound;
    mapping(uint256 => Round) public rounds; // roundIndex => Round

    // Unique investors list per round; push only on first buy per address per round
    mapping(uint256 => address[]) public investorsPerRound; // roundIndex => unique investors

    // roundIndex => (investor => key count)
    mapping(uint256 => mapping(address => uint256)) public keysInvestedPerRound;

    // user => referrer
    mapping(address => address) public referrer;

    // user => dividends to withdraw (across rounds)
    mapping(address => uint256) public pendingPlayerDividends;
    mapping(address => uint256) public pendingReferralDividends;
    mapping(address => uint256) public pendingWinDividends;

    // Global winners tracking - Simple and gas efficient!
    address[] public allReferrals;
    address[] public allWinners;               // All unique winners (order = chronological)
    mapping(address => Player) public players; // player => Player data
    mapping(address => bool) public hasWon;    // O(1) check if someone won before
    mapping(address => bool) public hasReferred; // O(1) check if someone has referred before

    // team wallet (immutable for cheaper reads)
    address public immutable TEAM_WALLET;

    // ---------- Events ----------
    event RoundStarted(uint256 indexed roundIndex, uint256 pot, uint256 startTime, uint256 endTime);
    event KeyBought(uint256 indexed roundIndex, address indexed investor, uint256 amount, uint256 newPrice);
    event DividendsClaimed(address indexed account, uint256 amount);
    event RoundFinalized(uint256 indexed roundIndex, address indexed winner, uint256 pot);
    event ReferalAttributed(address indexed referrer, address indexed player, uint256 amount);
    
    // ---------- Errors ----------
    error NoDividends();
    error RoundNotFinished();
    error InvalidTeamWallet();
    error InvalidToken();
    error TransferFailed();

    constructor(address _teamWallet, address _token) Ownable(msg.sender) {
        if(_teamWallet == address(0)) revert InvalidTeamWallet();
        if(_token == address(0)) revert InvalidToken();
        TEAM_WALLET = _teamWallet;
        TOKEN = IERC20(_token);
        currentRound = 0;
        _startRound(0);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }
    
    function setInitialKeyPrice(uint256 _initialKeyPrice) external onlyOwner {
        INITIAL_KEY_PRICE = _initialKeyPrice;
    }
    
    function setPriceIncreasePercentage(uint256 _priceIncreasePercentage) external onlyOwner {
        PRICE_INCREASE_PERCENTAGE = _priceIncreasePercentage;
    }
    
    function setTimePerKey(uint256 _timePerKey) external onlyOwner {
        TIME_PER_KEY = _timePerKey;
    }
    
    function setMaxTime(uint256 _maxTime) external onlyOwner {
        MAX_TIME = _maxTime;
    }

    // ---------- Internal ----------
    function _startRound(uint256 _seed) internal {
        unchecked { currentRound++; }
        Round memory round = Round({
            pot: _seed,
            keysUsed: 0,
            price: INITIAL_KEY_PRICE,
            startTime: block.timestamp,
            endTime: block.timestamp + INITIAL_ROUND_TIME,
            winner: address(0),
            lastBuyer: address(0),
            status: RoundStatus.Active,
            startBlock: block.number
        });

        rounds[currentRound] = round;
        emit RoundStarted(currentRound, round.pot, round.startTime, round.endTime);
    }

    function _completeRound() internal {
        Round storage round = rounds[currentRound];
        if (block.timestamp < round.endTime) revert RoundNotFinished();
        
        round.status = RoundStatus.Finished;

        // Winner is the last buyer of the round, not the caller finalizing the round.
        if(round.keysUsed == 0) {
            round.status = RoundStatus.Cancelled;
            // Start next round with seed
            _startRound(round.pot);
            return;
        }

        address winnerAddr = round.lastBuyer;
        round.winner = winnerAddr;

        uint256 pot = round.pot; // total contributed this round
        uint256 totalKeys = round.keysUsed;

        // Compute fixed shares from the pot based on spec
        uint256 winnerShare = (pot * POT_FEE) / 100;
        uint256 dividendsPool = (pot * DIVIDENDS_FEE) / 100;
        uint256 referralPool = (pot * REFERRAL_FEE) / 100;
        uint256 teamShare = (pot * TEAM_FEE) / 100;
        uint256 seed = (pot * SEED_FEE) / 100;

        // Pay winner
        pendingWinDividends[winnerAddr] += winnerShare;
        Player storage winnerPlayerData = players[winnerAddr];
        winnerPlayerData.allEarnings.winDividends += winnerShare;

        uint256 unassignedReferralFees = 0;

        // Distribute dividends proportionally to keys, iterating each unique investor ONCE
        if (totalKeys > 0) {
            address[] storage addrs = investorsPerRound[currentRound];
            uint256 len = addrs.length;
            for (uint256 i = 0; i < len; ) {
                address investor = addrs[i];
                uint256 userKeys = keysInvestedPerRound[currentRound][investor];
                // proportional share (truncates remainder)
                uint256 share = (dividendsPool * userKeys) / totalKeys;
                if (share > 0) {
                    pendingPlayerDividends[investor] += share;
                    Player storage investorPlayerData = players[investor];
                    investorPlayerData.allEarnings.playerDividends += share;
                }

                uint256 referralShare = (referralPool * userKeys) / totalKeys;
                bool hasReferrer = referrer[investor] != address(0);
                if (referralShare > 0) {
                    if (hasReferrer) {
                        // Pay to referrer
                        pendingReferralDividends[referrer[investor]] += referralShare;
                        emit ReferalAttributed(referrer[investor], investor, referralShare);
                    } else {
                        // No referrer - add to unassigned fees for team
                        unassignedReferralFees += referralShare;
                    }
                }

                unchecked { ++i; }
            }
        }

        // Pay team (base team fee + unassigned referral fees)
        uint256 totalTeamPayment = teamShare + unassignedReferralFees;
        if (totalTeamPayment > 0) {
            bool success = TOKEN.transfer(TEAM_WALLET, totalTeamPayment);
            if(!success) revert TransferFailed();
        }

        // Start next round with seed
        _startRound(seed);

        emit RoundFinalized(currentRound - 1, round.winner, pot);

        // Clear storage of the finished round's investor list to free gas in future ops
        delete investorsPerRound[currentRound - 1];
    }

    // ---------- External ----------
    /**
     * Buy a key for the current round.
     * - If timer expired and there were buys, this call finalizes the round, starts the next round and invests in it.
     * - Otherwise, records buy, extends timer, increases price, and tracks unique investors.
     */
    function buyKey(address _referrer) external nonReentrant whenNotPaused {
        Round storage round = rounds[currentRound];
        uint256 price = round.price;

        // If round had activity and timer expired, finalize first.
        if (block.timestamp > round.endTime && round.keysUsed != 0) {
            _completeRound();
            round = rounds[currentRound];
        }

        // Set referrer once; disallow self-referral
        if (_referrer != address(0) && _referrer != msg.sender && referrer[msg.sender] == address(0)) {
            referrer[msg.sender] = _referrer;
            if(!hasReferred[_referrer]) {
                allReferrals.push(_referrer);
                hasReferred[_referrer] = true;
            }
        }

        // Pull tokens from buyer
        bool success = TOKEN.transferFrom(msg.sender, address(this), price);
        if(!success) revert TransferFailed();

        // Account contribution (keep gross pot and pot aligned for now)
        round.pot += price;
        // Track unique investors only once per round (prevents dividend overcount)
        if (keysInvestedPerRound[currentRound][msg.sender] == 0) {
            investorsPerRound[currentRound].push(msg.sender);
        }

        // Update key count
        unchecked { round.keysUsed += 1; }
        keysInvestedPerRound[currentRound][msg.sender] += 1;

        // Update price and timer every 5 keys
        if (round.keysUsed % 5 == 0) {
            round.price = (round.price * (100 + PRICE_INCREASE_PERCENTAGE)) / 100;
        }

        round.endTime = round.endTime + TIME_PER_KEY;
        if(round.endTime > block.timestamp + MAX_TIME) {
            round.endTime = block.timestamp + MAX_TIME;
        }

        round.lastBuyer = msg.sender;

        emit KeyBought(currentRound, msg.sender, price, round.price);
    }

    /**
     * Claim accumulated dividends (from any completed rounds).
     */
    function claimDividends() external nonReentrant whenNotPaused {
        uint256 amount = pendingPlayerDividends[msg.sender] + pendingReferralDividends[msg.sender] + pendingWinDividends[msg.sender];
        if(amount == 0) revert NoDividends();
        pendingPlayerDividends[msg.sender] = 0;
        pendingReferralDividends[msg.sender] = 0;
        pendingWinDividends[msg.sender] = 0;

        TOKEN.safeTransfer(msg.sender, amount);

        emit DividendsClaimed(msg.sender, amount);
    }

    function finalizeRound() external nonReentrant whenNotPaused {
        _completeRound();
    }

    // ---------- Views ----------
    function timeLeft() external view returns (uint256) {
        Round storage round = rounds[currentRound];
        if (block.timestamp >= round.endTime) return 0;
        return round.endTime - block.timestamp;
    }

    function currentPrice() external view returns (uint256) {
        return rounds[currentRound].price;
    } 

    function myDividends() external view returns (Dividends memory) {
        return Dividends({
            playerDividends: pendingPlayerDividends[msg.sender],
            referralDividends: pendingReferralDividends[msg.sender],
            winDividends: pendingWinDividends[msg.sender]
        });
    }

    // ---------- Receive ----------
    receive() external payable {
        revert("Not allowed");
    }
}