// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script, console} from "forge-std/Script.sol";
import {ThePot} from "../../src/ThePot.sol";

contract UpdateInitialKeyPrice is Script {
    // Contract address - UPDATE THIS WITH YOUR DEPLOYED CONTRACT ADDRESS
    address constant THE_POT_ADDRESS = 0x0000000000000000000000000000000000000000;
    
    // Default new initial key price (in USDC units with 6 decimals)
    // 200_000 = 0.2 USDC, 500_000 = 0.5 USDC, 1_000_000 = 1.0 USDC
    uint256 constant newPrice = 500_000;

    function run() public {
        // Validate the contract address
        require(THE_POT_ADDRESS != address(0), "Please update THE_POT_ADDRESS with your deployed contract address");
        
        vm.startBroadcast();
        
        ThePot thePot = ThePot(payable(THE_POT_ADDRESS));
        
        thePot.setInitialKeyPrice(newPrice);
        
        console.log("[+] Successfully updated initial key price to", newPrice);

        vm.stopBroadcast();
    }
}
