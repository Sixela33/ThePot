
# Fomo3D Smart Contract

## Overview
This is a Solidity smart contract for the Fomo3D game on Base network. The contract handles key purchases, dividend distribution, and round management.

## Deployment

forge script script/Counter.s.sol 
--private-key=[YourPrivateKey] --rpc-url= [RPC_URL] --via-ir --broadca
st

## Features
- **Key Purchases**: Players can buy keys to extend the game timer
- **Dividend System**: 10% of each purchase is distributed to existing key holders
- **Referral System**: 5% bonus for referring new players
- **Round Management**: Automatic round ending and new round initialization
- **Pot Distribution**: Winner takes the entire pot when timer expires

## Contract Functions

### Public Functions
- `buyKeys(uint256 _keys, address _referrer)`: Purchase keys with optional referrer
- `withdrawDividends()`: Withdraw accumulated dividends and referral earnings
- `endRound()`: End the current round when timer expires
- `getGameState()`: Get current game state (pot, keys, timer, etc.)
- `getPlayerData(address _player)`: Get player's key count and earnings
- `getTimeLeft()`: Get remaining time in current round

### Game Mechanics
- **Timer Extension**: Each key adds 20 seconds (max 1 hour total)
- **Fund Distribution**: 80% pot, 10% dividends, 5% team, 5% referral
- **Key Price**: Fixed at 0.01 ETH per key
- **Max Keys per Transaction**: 100 keys

## Foundry

**Foundry is a blazing fast, portable and modular toolkit for Ethereum application development written in Rust.**

Foundry consists of:

-   **Forge**: Ethereum testing framework (like Truffle, Hardhat and DappTools).
-   **Cast**: Swiss army knife for interacting with EVM smart contracts, sending transactions and getting chain data.
-   **Anvil**: Local Ethereum node, akin to Ganache, Hardhat Network.
-   **Chisel**: Fast, utilitarian, and verbose solidity REPL.

## Documentation

https://book.getfoundry.sh/

## Usage

### Build

```shell
$ forge build
```

### Test

```shell
$ forge test
```

### Format

```shell
$ forge fmt
```

### Gas Snapshots

```shell
$ forge snapshot
```

### Anvil

```shell
$ anvil
```

### Deploy

```shell
$ forge script script/Counter.s.sol:CounterScript --rpc-url <your_rpc_url> --private-key <your_private_key>
```

### Cast

```shell
$ cast <subcommand>
```

### Help

```shell
$ forge --help
$ anvil --help
$ cast --help
```