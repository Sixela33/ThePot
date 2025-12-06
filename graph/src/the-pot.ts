import {
  DividendsClaimed as DividendsClaimedEvent,
  KeyBought as KeyBoughtEvent,
  RoundFinalized as RoundFinalizedEvent,
  RoundStarted as RoundStartedEvent,
  ReferalAttributed as ReferalAttributedEvent
} from "../generated/ThePot/ThePot"
import {
  DividendsClaimed,
  KeyBought,
  RoundFinalized,
  RoundStarted,
  ReferalAttributed
} from "../generated/schema"

export function handleDividendsClaimed(event: DividendsClaimedEvent): void {
  let entity = new DividendsClaimed(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.amount = event.params.amount

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp

  entity.save()
}

export function handleKeyBought(event: KeyBoughtEvent): void {
  let entity = new KeyBought(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.roundIndex = event.params.roundIndex
  entity.investor = event.params.investor
  entity.amount = event.params.amount
  entity.newPrice = event.params.newPrice

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp

  entity.save()
}

export function handleRoundFinalized(event: RoundFinalizedEvent): void {
  let entity = new RoundFinalized(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.roundIndex = event.params.roundIndex
  entity.winner = event.params.winner
  entity.pot = event.params.pot

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp

  entity.save()
}

export function handleRoundStarted(event: RoundStartedEvent): void {
  let entity = new RoundStarted(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.roundIndex = event.params.roundIndex
  entity.pot = event.params.pot
  entity.startTime = event.params.startTime
  entity.endTime = event.params.endTime

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp

  entity.save()
}

export function handleReferalAttributed(event: ReferalAttributedEvent): void {
  let entity = new ReferalAttributed(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.referrer = event.params.referrer
  entity.player = event.params.player
  entity.amount = event.params.amount

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp

  entity.save()
}