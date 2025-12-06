// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;


import {Script, console} from "forge-std/Script.sol";
import {ThePot} from "../src/ThePot.sol";
import {USDC} from "../src/USDC.sol";
import {console2} from "forge-std/console2.sol";

contract ThePotScript is Script {
    ThePot public thePot;
    USDC public usdc;
    function setUp() public {}

    function run() public {
        vm.startBroadcast();

        address teamWallet = 0x72F9B62e07830e841076bF05648cD25b5067D5D7;
        // usdc = new USDC(teamWallet);
        USDC usdc = new USDC(teamWallet);
        thePot = new ThePot(teamWallet, address(usdc));

        console2.log("ThePot deployed to", address(thePot));
        console2.log("USDC deployed to", address(usdc));

        vm.stopBroadcast();
    }
}
