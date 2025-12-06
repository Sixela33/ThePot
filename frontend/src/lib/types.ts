

export type RoundData = {
    pot: bigint
    keysUsed: bigint
    price: bigint
    startTime: bigint
    endTime: bigint
    winner: `0x${string}`
    lastBuyer: `0x${string}`
    status: number // 0 Active, 1 Finished, 2 Cancelled,
    startBlock: bigint
  }

export type ContractState = {
    currentRound?: bigint
    round?: RoundData
    timeLeft?: bigint
    currentPrice?: bigint
    loadingBalance: boolean
    totalDividends?: bigint
    dividends?: {
      playerDividends: bigint
      referralDividends: bigint
      winDividends: bigint
    }
    isLoading: boolean
    error?: string
    usdcBalance?: {
      formatted: string
      value: bigint
    }
    allowance?: bigint
    timeLeftRealtime?: number
    address?: `0x${string}`
    isConnected: boolean
    lastTransactionHash?: `0x${string}`
    dataLastUpdated?: number
  }