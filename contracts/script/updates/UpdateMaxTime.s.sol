// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script, console} from "forge-std/Script.sol";
import {ThePot} from "../../src/ThePot.sol";

contract UpdateMaxTime is Script {
    // Contract address - UPDATE THIS WITH YOUR DEPLOYED CONTRACT ADDRESS
    address constant THE_POT_ADDRESS = 0x0000000000000000000000000000000000000000;
    
    uint256 constant newMaxTime = 24 hours;

    function run() public {
        require(THE_POT_ADDRESS != address(0), "Please update THE_POT_ADDRESS with your deployed contract address");
        
        vm.startBroadcast();
        
        ThePot thePot = ThePot(payable(THE_POT_ADDRESS));

        
        thePot.setMaxTime(newMaxTime);
        
        console.log("[+] Successfully updated max time to", newMaxTime);
        
        vm.stopBroadcast();
    }
}
