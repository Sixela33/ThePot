// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Test, console} from "forge-std/Test.sol";
import {ThePot} from "../src/ThePot.sol";
import {ERC20Mock} from "../lib/openzeppelin-contracts/contracts/mocks/token/ERC20Mock.sol";


contract ThePotUpdateFunctionsTest is Test {
    ThePot public thePot;
    ERC20Mock public usdc;
    address internal owner = address(0x1000);
    address internal nonOwner = address(0x1001);

    function setUp() public {
        usdc = new ERC20Mock();
        vm.startPrank(owner);
        thePot = new ThePot(owner, address(usdc));
        vm.stopPrank();
    }

    // ---------- Tests: setInitialKeyPrice ----------
    function test_setInitialKeyPrice_success() public {
        uint256 newPrice = 500_000;
        
        vm.startPrank(owner);
        thePot.setInitialKeyPrice(newPrice);
        vm.stopPrank();
        
        assertEq(thePot.INITIAL_KEY_PRICE(), newPrice);
    }

    function test_setInitialKeyPrice_only_owner() public {
        uint256 newPrice = 500_000;
        
        vm.startPrank(nonOwner);
        vm.expectRevert();
        thePot.setInitialKeyPrice(newPrice);
        vm.stopPrank();
    }

    function test_setInitialKeyPrice_affects_new_rounds() public {
        uint256 newPrice = 500_000;
        
        // Set new price
        vm.startPrank(owner);
        thePot.setInitialKeyPrice(newPrice);
        vm.stopPrank();
        
        // Complete current round to start a new one
        _buyKeyAndCompleteRound();
        
        // Check that new round uses the new initial price
        (, , uint256 price, , , , , , ) = thePot.rounds(thePot.currentRound());
        assertEq(price, newPrice);
    }

    // ---------- Tests: setPriceIncreasePercentage ----------
    function test_setPriceIncreasePercentage_success() public {
        uint256 newPercentage = 10;
        
        vm.startPrank(owner);
        thePot.setPriceIncreasePercentage(newPercentage);
        vm.stopPrank();
        
        assertEq(thePot.PRICE_INCREASE_PERCENTAGE(), newPercentage);
    }

    function test_setPriceIncreasePercentage_only_owner() public {
        uint256 newPercentage = 10;
        
        vm.startPrank(nonOwner);
        vm.expectRevert();
        thePot.setPriceIncreasePercentage(newPercentage);
        vm.stopPrank();
    }

    function test_setPriceIncreasePercentage_affects_price_calculation() public {
        uint256 newPercentage = 20; // 20% increase
        
        // Set new percentage
        vm.startPrank(owner);
        thePot.setPriceIncreasePercentage(newPercentage);
        vm.stopPrank();
        
        // Buy 5 keys to trigger price increase
        address buyer = address(0x2000);
        usdc.mint(buyer, 1e24);
        
        uint256 initialPrice = thePot.INITIAL_KEY_PRICE();
        
        for (uint256 i = 0; i < 5; i++) {
            vm.startPrank(buyer);
            usdc.approve(address(thePot), initialPrice * 2); // Approve enough for price increases
            thePot.buyKey(address(0));
            vm.stopPrank();
        }
        
        // Check that price increased by 20%
        (, , uint256 currentPrice, , , , , , ) = thePot.rounds(thePot.currentRound());
        uint256 expectedPrice = (initialPrice * (100 + newPercentage)) / 100;
        assertEq(currentPrice, expectedPrice);
    }

    // ---------- Tests: setTimePerKey ----------
    function test_setTimePerKey_success() public {
        uint256 newTimePerKey = 60 seconds;
        
        vm.startPrank(owner);
        thePot.setTimePerKey(newTimePerKey);
        vm.stopPrank();
        
        assertEq(thePot.TIME_PER_KEY(), newTimePerKey);
    }

    function test_setTimePerKey_only_owner() public {
        uint256 newTimePerKey = 60 seconds;
        
        vm.startPrank(nonOwner);
        vm.expectRevert();
        thePot.setTimePerKey(newTimePerKey);
        vm.stopPrank();
    }

    function test_setTimePerKey_affects_timer_extension() public {
        uint256 newTimePerKey = 60 seconds;
        
        // Set new time per key
        vm.startPrank(owner);
        thePot.setTimePerKey(newTimePerKey);
        vm.stopPrank();
        
        // Get initial end time
        (, , , , uint256 endTimeBefore, , , , ) = thePot.rounds(thePot.currentRound());
        
        // Buy a key
        address buyer = address(0x2000);
        usdc.mint(buyer, 1e24);
        vm.startPrank(buyer);
        usdc.approve(address(thePot), 1e24);
        thePot.buyKey(address(0));
        vm.stopPrank();
        
        // Check that timer extended by new time per key
        (, , , , uint256 endTimeAfter, , , , ) = thePot.rounds(thePot.currentRound());
        assertEq(endTimeAfter - endTimeBefore, newTimePerKey);
    }

    // ---------- Tests: setMaxTime ----------
    function test_setMaxTime_success() public {
        uint256 newMaxTime = 24 hours;
        
        vm.startPrank(owner);
        thePot.setMaxTime(newMaxTime);
        vm.stopPrank();
        
        assertEq(thePot.MAX_TIME(), newMaxTime);
    }

    function test_setMaxTime_only_owner() public {
        uint256 newMaxTime = 24 hours;
        
        vm.startPrank(nonOwner);
        vm.expectRevert();
        thePot.setMaxTime(newMaxTime);
        vm.stopPrank();
    }

    function test_setMaxTime_limits_timer_extension() public {
        uint256 newMaxTime = 1 hours;
        
        // Set new max time
        vm.startPrank(owner);
        thePot.setMaxTime(newMaxTime);
        vm.stopPrank();
        
        // Buy many keys to try to exceed max time
        address buyer = address(0x2000);
        usdc.mint(buyer, 1e24);
        
        for (uint256 i = 0; i < 10; i++) {
            vm.startPrank(buyer);
            usdc.approve(address(thePot), 1e24);
            thePot.buyKey(address(0));
            vm.stopPrank();
        }
        
        // Check that end time doesn't exceed max time from current timestamp
        (, , , , uint256 endTime, , , , ) = thePot.rounds(thePot.currentRound());
        assertLe(endTime, block.timestamp + newMaxTime);
    }

    // ---------- Helper functions ----------
    function _buyKeyAndCompleteRound() internal {
        address buyer = address(0x2000);
        usdc.mint(buyer, 1e24);
        
        vm.startPrank(buyer);
        usdc.approve(address(thePot), 1e24);
        thePot.buyKey(address(0));
        vm.stopPrank();
        
        // Warp past end time and finalize
        (, , , , uint256 endTime, , , , ) = thePot.rounds(thePot.currentRound());
        vm.warp(endTime + 1);
        thePot.finalizeRound();
    }
}
