// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script, console} from "forge-std/Script.sol";
import {ThePot} from "../../src/ThePot.sol";

contract UpdateTimePerKey is Script {
    // Contract address - UPDATE THIS WITH YOUR DEPLOYED CONTRACT ADDRESS
    address constant THE_POT_ADDRESS = 0x0000000000000000000000000000000000000001;
    
    uint256 constant newTime = 60;

    function run() public {
        require(THE_POT_ADDRESS != address(0), "Please update THE_POT_ADDRESS with your deployed contract address");
        
        vm.startBroadcast();

        ThePot thePot = ThePot(payable(THE_POT_ADDRESS));

        thePot.setTimePerKey(newTime);
        
        console.log("[+] Successfully updated time per key to", newTime);
        
        vm.stopBroadcast();
    }
}
