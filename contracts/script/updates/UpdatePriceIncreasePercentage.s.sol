// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script, console} from "forge-std/Script.sol";
import {ThePot} from "../../src/ThePot.sol";

contract UpdatePriceIncreasePercentage is Script {
    // Contract address - UPDATE THIS WITH YOUR DEPLOYED CONTRACT ADDRESS
    address constant THE_POT_ADDRESS = 0x0000000000000000000000000000000000000000;
    
    // Default new price increase percentage (in basis points, e.g., 10 = 10%)
    uint256 constant newPercentage = 10;

    function run() public {
        // Validate the contract address
        require(THE_POT_ADDRESS != address(0), "Please update THE_POT_ADDRESS with your deployed contract address");
        
        vm.startBroadcast();
        
        ThePot thePot = ThePot(payable(THE_POT_ADDRESS));
        
        thePot.setPriceIncreasePercentage(newPercentage);
        
        console.log("[+] Successfully updated price increase percentage to", newPercentage);
        
        vm.stopBroadcast();
    }
}
