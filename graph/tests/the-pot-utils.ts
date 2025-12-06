import { newMockEvent } from "matchstick-as"
import { ethereum, Address, BigInt } from "@graphprotocol/graph-ts"
import {
  DividendsClaimed,
  KeyBought,
  OwnershipTransferred,
  Paused,
  RoundCompleted,
  RoundFinalized,
  RoundStarted,
  Unpaused
} from "../generated/ThePot/ThePot"

export function createDividendsClaimedEvent(
  account: Address,
  amount: BigInt
): DividendsClaimed {
  let dividendsClaimedEvent = changetype<DividendsClaimed>(newMockEvent())

  dividendsClaimedEvent.parameters = new Array()

  dividendsClaimedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  dividendsClaimedEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )

  return dividendsClaimedEvent
}

export function createKeyBoughtEvent(
  roundIndex: BigInt,
  investor: Address,
  amount: BigInt,
  newPrice: BigInt
): KeyBought {
  let keyBoughtEvent = changetype<KeyBought>(newMockEvent())

  keyBoughtEvent.parameters = new Array()

  keyBoughtEvent.parameters.push(
    new ethereum.EventParam(
      "roundIndex",
      ethereum.Value.fromUnsignedBigInt(roundIndex)
    )
  )
  keyBoughtEvent.parameters.push(
    new ethereum.EventParam("investor", ethereum.Value.fromAddress(investor))
  )
  keyBoughtEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  keyBoughtEvent.parameters.push(
    new ethereum.EventParam(
      "newPrice",
      ethereum.Value.fromUnsignedBigInt(newPrice)
    )
  )

  return keyBoughtEvent
}

export function createOwnershipTransferredEvent(
  previousOwner: Address,
  newOwner: Address
): OwnershipTransferred {
  let ownershipTransferredEvent =
    changetype<OwnershipTransferred>(newMockEvent())

  ownershipTransferredEvent.parameters = new Array()

  ownershipTransferredEvent.parameters.push(
    new ethereum.EventParam(
      "previousOwner",
      ethereum.Value.fromAddress(previousOwner)
    )
  )
  ownershipTransferredEvent.parameters.push(
    new ethereum.EventParam("newOwner", ethereum.Value.fromAddress(newOwner))
  )

  return ownershipTransferredEvent
}

export function createPausedEvent(account: Address): Paused {
  let pausedEvent = changetype<Paused>(newMockEvent())

  pausedEvent.parameters = new Array()

  pausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return pausedEvent
}

export function createRoundCompletedEvent(
  roundIndex: BigInt,
  winner: Address,
  pot: BigInt
): RoundCompleted {
  let roundCompletedEvent = changetype<RoundCompleted>(newMockEvent())

  roundCompletedEvent.parameters = new Array()

  roundCompletedEvent.parameters.push(
    new ethereum.EventParam(
      "roundIndex",
      ethereum.Value.fromUnsignedBigInt(roundIndex)
    )
  )
  roundCompletedEvent.parameters.push(
    new ethereum.EventParam("winner", ethereum.Value.fromAddress(winner))
  )
  roundCompletedEvent.parameters.push(
    new ethereum.EventParam("pot", ethereum.Value.fromUnsignedBigInt(pot))
  )

  return roundCompletedEvent
}

export function createRoundFinalizedEvent(
  roundIndex: BigInt,
  winner: Address,
  pot: BigInt
): RoundFinalized {
  let roundFinalizedEvent = changetype<RoundFinalized>(newMockEvent())

  roundFinalizedEvent.parameters = new Array()

  roundFinalizedEvent.parameters.push(
    new ethereum.EventParam(
      "roundIndex",
      ethereum.Value.fromUnsignedBigInt(roundIndex)
    )
  )
  roundFinalizedEvent.parameters.push(
    new ethereum.EventParam("winner", ethereum.Value.fromAddress(winner))
  )
  roundFinalizedEvent.parameters.push(
    new ethereum.EventParam("pot", ethereum.Value.fromUnsignedBigInt(pot))
  )

  return roundFinalizedEvent
}

export function createRoundStartedEvent(
  roundIndex: BigInt,
  pot: BigInt,
  startTime: BigInt,
  endTime: BigInt
): RoundStarted {
  let roundStartedEvent = changetype<RoundStarted>(newMockEvent())

  roundStartedEvent.parameters = new Array()

  roundStartedEvent.parameters.push(
    new ethereum.EventParam(
      "roundIndex",
      ethereum.Value.fromUnsignedBigInt(roundIndex)
    )
  )
  roundStartedEvent.parameters.push(
    new ethereum.EventParam("pot", ethereum.Value.fromUnsignedBigInt(pot))
  )
  roundStartedEvent.parameters.push(
    new ethereum.EventParam(
      "startTime",
      ethereum.Value.fromUnsignedBigInt(startTime)
    )
  )
  roundStartedEvent.parameters.push(
    new ethereum.EventParam(
      "endTime",
      ethereum.Value.fromUnsignedBigInt(endTime)
    )
  )

  return roundStartedEvent
}

export function createUnpausedEvent(account: Address): Unpaused {
  let unpausedEvent = changetype<Unpaused>(newMockEvent())

  unpausedEvent.parameters = new Array()

  unpausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return unpausedEvent
}
