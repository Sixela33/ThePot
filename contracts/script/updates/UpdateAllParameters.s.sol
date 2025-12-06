// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script, console} from "forge-std/Script.sol";
import {ThePot} from "../../src/ThePot.sol";


contract UpdateAllParameters is Script {
    // Contract address - UPDATE THIS WITH YOUR DEPLOYED CONTRACT ADDRESS
    address constant THE_POT_ADDRESS = 0x0000000000000000000000000000000000000000;
    
    // Default values
    uint256 constant newInitialKeyPrice = 500_000;
    uint256 constant newPriceIncreasePercentage = 10;
    uint256 constant newTimePerKey = 60;
    uint256 constant newMaxTime = 24 hours;

    function run() public {
        require(THE_POT_ADDRESS != address(0), "Please update THE_POT_ADDRESS with your deployed contract address");
               
        vm.startBroadcast();
        
        ThePot thePot = ThePot(payable(THE_POT_ADDRESS));
        
        thePot.setInitialKeyPrice(newInitialKeyPrice);
        console.log("[+] Updated initial key price to", newInitialKeyPrice);
        
        thePot.setPriceIncreasePercentage(newPriceIncreasePercentage);
        console.log("[+] Updated price increase percentage to", newPriceIncreasePercentage);
        
        thePot.setTimePerKey(newTimePerKey);
        console.log("[+] Updated time per key to", newTimePerKey);
        
        thePot.setMaxTime(newMaxTime);
        console.log("[+] Updated max time");
        
        console.log("\n Successfully updated all parameters!");
        
        vm.stopBroadcast();
    }
}
