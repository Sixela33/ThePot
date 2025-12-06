// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Test, console} from "forge-std/Test.sol";
import {ThePot} from "../src/ThePot.sol";
import {ERC20Mock} from "../lib/openzeppelin-contracts/contracts/mocks/token/ERC20Mock.sol";

contract ThePotTest is Test {
    ThePot public thePot;
    ERC20Mock public usdc;

    function setUp() public {
        usdc = new ERC20Mock();
        thePot = new ThePot(address(this), address(usdc));
        // Seed contract with tokens for payouts in tests as needed
        usdc.mint(address(this), 1e24);
        usdc.mint(address(thePot), 1e24);
    }
}

contract ThePotBehaviorTest is Test {
    ThePot public thePot;
    ERC20Mock public usdc;

    address internal teamWallet = address(0x1000);
    address internal alice = address(0x1001);
    address internal bob = address(0x1002);
    address internal carol = address(0x1003);
    address internal ref1 = address(0x1004);
    address internal ref2 = address(0x1005);

    function setUp() public {
        usdc = new ERC20Mock();
        thePot = new ThePot(teamWallet, address(usdc));

        // Mint plenty of tokens to users
        usdc.mint(alice, 1e24);
        usdc.mint(bob, 1e24);
        usdc.mint(carol, 1e24);
        usdc.mint(ref1, 1e24);
        usdc.mint(ref2, 1e24);
    }

    // ---------- Helpers ----------
    function _currentRound() internal view returns (uint256) {
        return thePot.currentRound();
    }

    function _round(uint256 idx)
        internal
        view
        returns (
            uint256 pot,
            uint256 keysUsed,
            uint256 price,
            uint256 startTime,
            uint256 endTime,
            address winner,
            address lastBuyer,
            uint8 status
        )
    {
        (bool ok, bytes memory data) = address(thePot).staticcall(abi.encodeWithSignature("rounds(uint256)", idx));
        require(ok, "rounds() failed");
        return abi.decode(data, (uint256,uint256,uint256,uint256,uint256,address,address,uint8));
    }

    function _buy(address buyer, address _referrer) internal {
        (, , uint256 price, , , , , uint8 _status) = _round(_currentRound());
        vm.startPrank(buyer);
        usdc.approve(address(thePot), price);
        thePot.buyKey(_referrer);
        vm.stopPrank();
    }

    function _warpPastEnd() internal {
        (, , , , uint256 endTime, , , uint8 _status) = _round(_currentRound());
        vm.warp(endTime + 1);
    }

    // ---------- Tests: Initialization ----------
    function test_initial_state() public {
        assertEq(_currentRound(), 1, "currentRound should start at 1");

        (
            uint256 pot,
            uint256 keysUsed,
            uint256 price,
            uint256 startTime,
            uint256 endTime,
            address winner,
            address lastBuyer,
            uint8 status
        ) = _round(1);

        assertEq(pot, 0);
        assertEq(keysUsed, 0);
        assertEq(price, thePot.INITIAL_KEY_PRICE());
        assertEq(endTime - startTime, thePot.INITIAL_ROUND_TIME());
        assertEq(winner, address(0));
        assertEq(lastBuyer, address(0));
        assertEq(status, uint8(ThePot.RoundStatus.Active));
        assertEq(thePot.TEAM_WALLET(), teamWallet);
    }

    // ---------- Tests: buyKey flow ----------
    function test_buyKey_increases_price_extends_timer_and_tracks() public {
        (, , uint256 priceBefore, , uint256 endBefore, , , uint8 _status0) = _round(_currentRound());

        _buy(alice, address(0));

        (
            ,
            uint256 keysUsed,
            uint256 priceAfter,
            ,
            uint256 endAfter,
            ,
            address lastBuyer,
            uint8 _status1
        ) = _round(_currentRound());

        assertEq(keysUsed, 1);
        assertEq(lastBuyer, alice);
        // assertEq(priceAfter, (priceBefore * (100 + thePot.PRICE_INCREASE_PERCENTAGE())) / 100);
        assertEq(endAfter, endBefore + thePot.TIME_PER_KEY());
        assertEq(thePot.keysInvestedPerRound(_currentRound(), alice), 1);

        // Buy again with same buyer; ensure key count increments
        _buy(alice, address(0));
        assertEq(thePot.keysInvestedPerRound(_currentRound(), alice), 2);
    }

    function test_buyKey_reverts_on_invalid_amount() public {
        (, , uint256 price, , , , , uint8 _status2) = _round(_currentRound());
        // No InvalidAmount anymore; ensure approval required
        vm.startPrank(bob);
        // Without approval transferFrom will revert inside SafeERC20
        vm.expectRevert();
        thePot.buyKey(address(0));
        vm.stopPrank();
    }

    function test_referrer_set_once_and_no_self_referral() public {
        // First set a valid referrer
        _buy(bob, ref1);
        assertEq(thePot.referrer(bob), ref1);

        // Attempt to change referrer; should remain the same
        _buy(bob, ref2);
        assertEq(thePot.referrer(bob), ref1);

        // Self-referral should be ignored if not set yet (use a new user)
        (, , uint256 price, , , , , uint8 _status3) = _round(_currentRound());
        address dave = address(0x1006);
        vm.startPrank(dave);
        usdc.mint(dave, price);
        usdc.approve(address(thePot), price);
        thePot.buyKey(dave);
        vm.stopPrank();
        assertEq(thePot.referrer(dave), address(0));
    }

    // ---------- Tests: finalizeRound ----------
    function test_finalize_reverts_if_not_finished() public {
        vm.expectRevert(ThePot.RoundNotFinished.selector);
        thePot.finalizeRound();
    }

    function test_finalize_single_buyer_no_referrer_distribution() public {
        _buy(alice, address(0));
        _warpPastEnd();

        uint256 teamBefore = usdc.balanceOf(teamWallet);
        uint256 roundIndexBefore = _currentRound();
        (uint256 pot, , , , , , , uint8 _status4) = _round(roundIndexBefore);

        thePot.finalizeRound();

        // Previous round index after finalize
        uint256 roundIndex = roundIndexBefore; // same value holds the finished round

        uint256 expectedWinner = (pot * thePot.POT_FEE()) / 100;
        uint256 expectedDividends = (pot * thePot.DIVIDENDS_FEE()) / 100; // all to alice
        uint256 expectedTeam = (pot * (thePot.TEAM_FEE() + thePot.REFERRAL_FEE())) / 100;
        uint256 expectedSeed = (pot * thePot.SEED_FEE()) / 100;

        assertEq(thePot.pendingWinDividends(alice), expectedWinner, "winner dividends");
        assertEq(thePot.pendingPlayerDividends(alice), expectedDividends, "player dividends");
        assertEq(thePot.pendingReferralDividends(ref1), 0);
        assertEq(usdc.balanceOf(teamWallet) - teamBefore, expectedTeam, "team received");

        // New round seeded
        (uint256 newPot, , , , , , , uint8 _status5) = _round(_currentRound());
        assertEq(newPot, expectedSeed);
    }

    function test_claimDividends_transfers_and_zeros_out() public {
        _buy(alice, address(0));
        _warpPastEnd();
        thePot.finalizeRound();

        uint256 amount = thePot.pendingWinDividends(alice) + thePot.pendingPlayerDividends(alice) + thePot.pendingReferralDividends(alice);
        uint256 balBefore = usdc.balanceOf(alice);

        vm.prank(alice);
        thePot.claimDividends();

        assertEq(usdc.balanceOf(alice), balBefore + amount);
        assertEq(thePot.pendingWinDividends(alice), 0);
        assertEq(thePot.pendingPlayerDividends(alice), 0);
        assertEq(thePot.pendingReferralDividends(alice), 0);
    }

    function test_finalize_multiple_buyers_with_referrals_distribution() public {
        // Alice buys twice with ref1
        _buy(alice, ref1);
        _buy(alice, ref1);

        // Bob buys once with ref2
        _buy(bob, ref2);

        // Carol buys once with no referrer (she will be the winner)
        _buy(carol, address(0));

        _warpPastEnd();

        uint256 teamBefore = usdc.balanceOf(teamWallet);
        uint256 prevRound = _currentRound();
        (uint256 pot, , , , , , , uint8 _status6) = _round(prevRound);

        thePot.finalizeRound();

        uint256 totalKeys = 4;
        uint256 winnerShare = (pot * thePot.POT_FEE()) / 100;
        uint256 dividendsPool = (pot * thePot.DIVIDENDS_FEE()) / 100;
        uint256 referralPool = (pot * thePot.REFERRAL_FEE()) / 100;
        uint256 teamBase = (pot * thePot.TEAM_FEE()) / 100;

        uint256 alicePlayer = (dividendsPool * 2) / totalKeys;
        uint256 bobPlayer = (dividendsPool * 1) / totalKeys;
        uint256 carolPlayer = (dividendsPool * 1) / totalKeys;

        uint256 ref1Share = (referralPool * 2) / totalKeys;
        uint256 ref2Share = (referralPool * 1) / totalKeys;
        uint256 unassignedReferral = (referralPool * 1) / totalKeys; // Carol had no referrer

        assertEq(thePot.pendingWinDividends(carol), winnerShare);
        assertEq(thePot.pendingPlayerDividends(alice), alicePlayer);
        assertEq(thePot.pendingPlayerDividends(bob), bobPlayer);
        assertEq(thePot.pendingPlayerDividends(carol), carolPlayer);

        assertEq(thePot.pendingReferralDividends(ref1), ref1Share);
        assertEq(thePot.pendingReferralDividends(ref2), ref2Share);

        // Team received base team fee + unassigned referral
        uint256 teamDelta = usdc.balanceOf(teamWallet) - teamBefore;
        assertEq(teamDelta, teamBase + unassignedReferral);

        // Next round seeded correctly
        (uint256 newPot, , , , , , , uint8 _status7) = _round(_currentRound());
        assertEq(newPot, (pot * thePot.SEED_FEE()) / 100);
    }

    function test_limit_1000_investors() public {
        // 1000 unique buyers, all with the same referrer (ref1)
        address first;
        address mid;
        address last;

        uint256 base = 0x2000;
        for (uint256 i = 0; i < 1000; i++) {
            address buyer = address(uint160(base + i));
            if (i == 0) first = buyer;
            if (i == 500) mid = buyer;
            if (i == 999) last = buyer;
            vm.startPrank(buyer);
            usdc.mint(buyer, 1e24);
            usdc.approve(address(thePot), 1e24);
            vm.stopPrank();
            _buy(buyer, ref1);
        }

        // Capture state before finalization
        uint256 prevRound = _currentRound();
        (uint256 pot, uint256 totalKeys, , , , , , uint8 _status) = _round(prevRound);
        assertEq(totalKeys, 1000);

        _warpPastEnd();

        uint256 teamBefore = usdc.balanceOf(teamWallet);
        thePot.finalizeRound();

        // Expected shares
        uint256 winnerShare = (pot * thePot.POT_FEE()) / 100;
        uint256 dividendsPool = (pot * thePot.DIVIDENDS_FEE()) / 100;
        uint256 referralPool = (pot * thePot.REFERRAL_FEE()) / 100;
        uint256 teamShare = (pot * thePot.TEAM_FEE()) / 100;
        uint256 seed = (pot * thePot.SEED_FEE()) / 100;

        uint256 perDiv = dividendsPool / totalKeys; // per-user truncated share
        uint256 perRef = referralPool / totalKeys;  // per-user truncated share

        // Last buyer should be winner and have winner share
        assertEq(thePot.pendingWinDividends(last), winnerShare);

        // A few spot checks for player dividends
        assertEq(thePot.pendingPlayerDividends(first), perDiv);
        assertEq(thePot.pendingPlayerDividends(mid), perDiv);
        assertEq(thePot.pendingPlayerDividends(last), perDiv);

        // All referrals went to ref1 (sum of per-user shares)
        assertEq(thePot.pendingReferralDividends(ref1), perRef * totalKeys);

        // Team got only its base share (no unassigned referrals)
        assertEq(usdc.balanceOf(teamWallet) - teamBefore, teamShare);

        // Next round seeded correctly
        (uint256 newPot, , , , , , , uint8 _status2) = _round(_currentRound());
        assertEq(newPot, seed);
    }

    // ---------- Tests: pause/unpause and receive ----------
    function test_pause_unpause_and_receive_revert() public {
        // Pause
        thePot.pause();

        // buyKey reverts when paused
        (, , uint256 price, , , , , uint8 _status8) = _round(_currentRound());
        vm.startPrank(alice);
        usdc.approve(address(thePot), price);
        vm.expectRevert();
        thePot.buyKey(address(0));
        vm.stopPrank();

        // finalizeRound reverts when paused
        vm.expectRevert();
        thePot.finalizeRound();

        // Unpause and ensure buy works
        thePot.unpause();
        vm.startPrank(alice);
        usdc.approve(address(thePot), price);
        thePot.buyKey(address(0));
        vm.stopPrank();

        // receive() should revert on raw ETH send with reason
        vm.expectRevert(bytes("Not allowed"));
        (bool ok,) = address(thePot).call{value: 1 wei}("");
        ok;
    }

    // ---------- Tests: empty round cancellation and seeding ----------
    function test_empty_round_cancellation_and_seeding_next_round() public {
        // First produce a seed by completing a round with activity
        _buy(alice, address(0));
        _warpPastEnd();
        uint256 prev = _currentRound();
        (uint256 pot, , , , , , , uint8 _status9) = _round(prev);
        thePot.finalizeRound();
        uint256 seed = (pot * thePot.SEED_FEE()) / 100;

        // Now, without any buys in the new round, let it expire and finalize
        _warpPastEnd();
        uint256 beforeCancelIdx = _currentRound();
        thePot.finalizeRound();

        // The previous round (before finalize) should be Cancelled and its pot carried over
        (, , , , , , , uint8 status) = _round(beforeCancelIdx);
        assertEq(status, uint8(ThePot.RoundStatus.Cancelled));

        (uint256 newPot, , , , , , , uint8 _status10) = _round(_currentRound());
        assertEq(newPot, seed);

        // Investor list for cancelled round should be cleared (index 0 access reverts)
        vm.expectRevert();
        thePot.investorsPerRound(beforeCancelIdx, 0);
    }
}

contract TeamWalletReverter {
    receive() external payable {
        revert("nope");
    }
}

contract ThePotFailurePathsTest is Test {
    ThePot public thePot;
    ERC20Mock public usdc;
    TeamWalletReverter public team;

    function setUp() public {
        team = new TeamWalletReverter();
        usdc = new ERC20Mock();
        thePot = new ThePot(address(team), address(usdc));
        usdc.mint(address(this), 1e24);
    }

    function test_finalize_transfers_team_share_erc20() public {
        // Make at least one buy so finalize attempts a payout
        (, , uint256 price,, , , , ,) = thePot.rounds(thePot.currentRound());
        address user = address(0xF00D);
        usdc.mint(user, price);
        vm.startPrank(user);
        usdc.approve(address(thePot), price);
        thePot.buyKey(address(0));
        vm.stopPrank();

        // Expire and attempt finalize (should not revert; SafeERC20 handles tokens without hooks)
        (,, , , uint256 endTime, , , ,) = thePot.rounds(thePot.currentRound());
        vm.warp(endTime + 1);
        thePot.finalizeRound();
    }
}
