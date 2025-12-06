"use client"

import { useQuery } from "@tanstack/react-query"
import { GraphQLClient, gql } from "graphql-request"

const subgraphID = process.env.NEXT_PUBLIC_SUBGRAPH_ID

// The Graph endpoint for the subgraph
// Replace with your actual deployed subgraph URL from The Graph Studio
const GRAPH_ENDPOINT = `https://api.studio.thegraph.com/query/${subgraphID}/thepot/version/latest`

const graphqlClient = new GraphQLClient(GRAPH_ENDPOINT)

// GraphQL Queries
const GET_TOP_WINNERS_QUERY = gql`
  query GetTopWinners($first: Int!, $orderBy: String!, $orderDirection: String!) {
    roundFinalizeds(
      first: $first
      orderBy: $orderBy
      orderDirection: $orderDirection
    ) {
      id
      roundIndex
      winner
      pot
      blockTimestamp
      blockNumber
    }
  }
`

const GET_WINNER_STATS_QUERY = gql`
  query GetWinnerStats($winners: [Bytes!]!) {
    roundFinalizeds(
      where: { winner_in: $winners }
      orderBy: blockTimestamp
      orderDirection: desc
    ) {
      id
      roundIndex
      winner
      pot
      blockTimestamp
      blockNumber
    }
  }
`

const GET_TOP_REFERRERS_QUERY = gql`
  query GetTopReferrers($first: Int!, $orderBy: String!, $orderDirection: String!) {
    referalAttributeds(
      first: $first
      orderBy: $orderBy
      orderDirection: $orderDirection
    ) {
      id
      referrer
      player
      amount
      blockTimestamp
      blockNumber
    }
  }
`

const GET_REFERRER_STATS_QUERY = gql`
  query GetReferrerStats($referrers: [Bytes!]!) {
    referalAttributeds(
      where: { referrer_in: $referrers }
      orderBy: blockTimestamp
      orderDirection: desc
    ) {
      id
      referrer
      player
      amount
      blockTimestamp
      blockNumber
    }
  }
`

const GET_KEY_PURCHASE_ACTIVITY_QUERY = gql`
  query GetKeyPurchaseActivity($first: Int!, $orderBy: String!, $orderDirection: String!) {
    keyBoughts(
      first: $first
      orderBy: $orderBy
      orderDirection: $orderDirection
    ) {
      id
      roundIndex
      investor
      amount
      newPrice
      blockTimestamp
      blockNumber
    }
  }
`

const GET_DIVIDENDS_CLAIMED_QUERY = gql`
  query GetDividendsClaimed($first: Int!, $orderBy: String!, $orderDirection: String!) {
    dividendsClaimeds(
      first: $first
      orderBy: $orderBy
      orderDirection: $orderDirection
    ) {
      id
      account
      amount
      blockTimestamp
      blockNumber
    }
  }
`

const GET_CURRENT_ROUND_QUERY = gql`
  query GetCurrentRound {
    roundStarteds(first: 1, orderBy: blockTimestamp, orderDirection: desc) {
      id
      roundIndex
      pot
      startTime
      endTime
      blockTimestamp
      blockNumber
    }
    keyBoughts(first: 1, orderBy: blockTimestamp, orderDirection: desc) {
      id
      newPrice
      blockTimestamp
    }
  }
`

const GET_LIVE_ACTIVITY_QUERY = gql`
  query GetLiveActivity($first: Int!) {
    keyBoughts(
      first: $first
      orderBy: blockTimestamp
      orderDirection: desc
    ) {
      id
      roundIndex
      investor
      amount
      newPrice
      blockTimestamp
      blockNumber
    }
  }
`

// Types
export interface RoundFinalized {
  id: string
  roundIndex: string
  winner: string
  pot: string
  blockTimestamp: string
  blockNumber: string
}

export interface ReferalAttributed {
  id: string
  referrer: string
  player: string
  amount: string
  blockTimestamp: string
  blockNumber: string
}

export interface KeyBought {
  id: string
  roundIndex: string
  investor: string
  amount: string
  newPrice: string
  blockTimestamp: string
  blockNumber: string
}

export interface DividendsClaimed {
  id: string
  account: string
  amount: string
  blockTimestamp: string
  blockNumber: string
}

export interface WinnerLeaderboard {
  address: string
  winCount: number
  totalWinnings: number
  lastWinTimestamp: number
  lastWinRound: number
  rank: number
}

export interface ReferrerLeaderboard {
  address: string
  referralCount: number
  totalReferralAmount: number
  lastReferralTimestamp: number
  rank: number
}

export interface PlayerActivity {
  address: string
  totalKeysPurchased: number
  totalAmountSpent: number
  totalDividendsClaimed: number
  lastActivityTimestamp: number
}

// Hook to get top winners leaderboard
export function useTopWinners(limit: number = 10) {
  return useQuery({
    queryKey: ['topWinners', limit],
    queryFn: async (): Promise<WinnerLeaderboard[]> => {
      if (!graphqlClient) {
        throw new Error("Subgraph not available. Please configure NEXT_PUBLIC_SUBGRAPH_URL environment variable.")
      }

      // First, get all recent round finalized events to identify unique winners
      const recentWins = await graphqlClient.request<{ roundFinalizeds: RoundFinalized[] }>(
        GET_TOP_WINNERS_QUERY,
        {
          first: 1000, // Get more data to find unique winners
          orderBy: "blockTimestamp",
          orderDirection: "desc"
        }
      )

      // Get unique winners
      const uniqueWinners = Array.from(new Set(recentWins.roundFinalizeds.map(w => w.winner)))

      if (uniqueWinners.length === 0) {
        return []
      }

      // Get all wins for these winners
      const allWins = await graphqlClient.request<{ roundFinalizeds: RoundFinalized[] }>(
        GET_WINNER_STATS_QUERY,
        {
          winners: uniqueWinners
        }
      )

      // Process and aggregate winner statistics
      const winnerStats = new Map<string, {
        winCount: number
        totalWinnings: number
        lastWinTimestamp: number
        lastWinRound: number
      }>()

      allWins.roundFinalizeds.forEach(win => {
        const existing = winnerStats.get(win.winner) || {
          winCount: 0,
          totalWinnings: 0,
          lastWinTimestamp: 0,
          lastWinRound: 0
        }

        const winTimestamp = parseInt(win.blockTimestamp)
        const winnings = parseFloat(win.pot) / 1e6 // Convert from wei to USDC (6 decimals)

        winnerStats.set(win.winner, {
          winCount: existing.winCount + 1,
          totalWinnings: existing.totalWinnings + winnings,
          lastWinTimestamp: Math.max(existing.lastWinTimestamp, winTimestamp),
          lastWinRound: winTimestamp > existing.lastWinTimestamp ? parseInt(win.roundIndex) : existing.lastWinRound
        })
      })

      // Convert to leaderboard format and sort by total winnings
      const leaderboard: WinnerLeaderboard[] = Array.from(winnerStats.entries())
        .map(([address, stats]) => ({
          address,
          ...stats,
          rank: 0 // Will be set after sorting
        }))
        .sort((a, b) => b.totalWinnings - a.totalWinnings)
        .slice(0, limit)
        .map((player, index) => ({ ...player, rank: index + 1 }))

      return leaderboard
    },
    staleTime: 300000, // 5 minutes - only refetch when truly stale
    refetchInterval: false // Disable polling - use event-driven updates
  })
}

// Hook to get top referrers leaderboard
export function useTopReferrers(limit: number = 10) {
  return useQuery({
    queryKey: ['topReferrers', limit],
    queryFn: async (): Promise<ReferrerLeaderboard[]> => {
      if (!graphqlClient) {
        throw new Error("Subgraph not available. Please configure NEXT_PUBLIC_SUBGRAPH_URL environment variable.")
      }

      // Get all referral attributed events
      const allReferrals = await graphqlClient.request<{ referalAttributeds: ReferalAttributed[] }>(
        GET_TOP_REFERRERS_QUERY,
        {
          first: 1000, // Get more data to aggregate properly
          orderBy: "blockTimestamp",
          orderDirection: "desc"
        }
      )

      if (allReferrals.referalAttributeds.length === 0) {
        return []
      }

      // Aggregate referrer statistics
      const referrerStats = new Map<string, {
        referralCount: number
        totalReferralAmount: number
        lastReferralTimestamp: number
      }>()

      allReferrals.referalAttributeds.forEach(referral => {
        const existing = referrerStats.get(referral.referrer) || {
          referralCount: 0,
          totalReferralAmount: 0,
          lastReferralTimestamp: 0
        }

        const referralTimestamp = parseInt(referral.blockTimestamp)
        const amount = parseFloat(referral.amount) / 1e6 // Convert from wei to USDC (6 decimals)

        referrerStats.set(referral.referrer, {
          referralCount: existing.referralCount + 1,
          totalReferralAmount: existing.totalReferralAmount + amount,
          lastReferralTimestamp: Math.max(existing.lastReferralTimestamp, referralTimestamp)
        })
      })

      // Convert to leaderboard format and sort by referral count
      const leaderboard: ReferrerLeaderboard[] = Array.from(referrerStats.entries())
        .map(([address, stats]) => ({
          address,
          ...stats,
          rank: 0 // Will be set after sorting
        }))
        .sort((a, b) => {
          // Sort by referral count first, then by total amount
          if (b.referralCount !== a.referralCount) {
            return b.referralCount - a.referralCount
          }
          return b.totalReferralAmount - a.totalReferralAmount
        })
        .slice(0, limit)
        .map((referrer, index) => ({ ...referrer, rank: index + 1 }))

      return leaderboard
    },
    staleTime: 300000, // 5 minutes - only refetch when truly stale
    refetchInterval: false // Disable polling - use event-driven updates
  })
}

// Hook to get player activity data for enhanced displays
export function usePlayerActivity(limit: number = 50) {
  return useQuery({
    queryKey: ['playerActivity', limit],
    queryFn: async (): Promise<PlayerActivity[]> => {
      if (!graphqlClient) {
        throw new Error("Subgraph not available. Please configure NEXT_PUBLIC_SUBGRAPH_URL environment variable.")
      }

      // Get recent key purchases and dividend claims in parallel
      const [keyPurchases, dividendsClaimed] = await Promise.all([
        graphqlClient.request<{ keyBoughts: KeyBought[] }>(
          GET_KEY_PURCHASE_ACTIVITY_QUERY,
          {
            first: 500,
            orderBy: "blockTimestamp",
            orderDirection: "desc"
          }
        ),
        graphqlClient.request<{ dividendsClaimeds: DividendsClaimed[] }>(
          GET_DIVIDENDS_CLAIMED_QUERY,
          {
            first: 500,
            orderBy: "blockTimestamp",
            orderDirection: "desc"
          }
        )
      ])

      // Aggregate player activity
      const playerActivity = new Map<string, {
        totalKeysPurchased: number
        totalAmountSpent: number
        totalDividendsClaimed: number
        lastActivityTimestamp: number
      }>()

      // Process key purchases
      keyPurchases.keyBoughts.forEach(purchase => {
        const existing = playerActivity.get(purchase.investor) || {
          totalKeysPurchased: 0,
          totalAmountSpent: 0,
          totalDividendsClaimed: 0,
          lastActivityTimestamp: 0
        }

        const purchaseTimestamp = parseInt(purchase.blockTimestamp)
        const amount = parseFloat(purchase.amount) / 1e6

        playerActivity.set(purchase.investor, {
          ...existing,
          totalKeysPurchased: existing.totalKeysPurchased + 1,
          totalAmountSpent: existing.totalAmountSpent + amount,
          lastActivityTimestamp: Math.max(existing.lastActivityTimestamp, purchaseTimestamp)
        })
      })

      // Process dividend claims
      dividendsClaimed.dividendsClaimeds.forEach(claim => {
        const existing = playerActivity.get(claim.account) || {
          totalKeysPurchased: 0,
          totalAmountSpent: 0,
          totalDividendsClaimed: 0,
          lastActivityTimestamp: 0
        }

        const claimTimestamp = parseInt(claim.blockTimestamp)
        const amount = parseFloat(claim.amount) / 1e6

        playerActivity.set(claim.account, {
          ...existing,
          totalDividendsClaimed: existing.totalDividendsClaimed + amount,
          lastActivityTimestamp: Math.max(existing.lastActivityTimestamp, claimTimestamp)
        })
      })

      // Convert to array and sort by activity
      const activity: PlayerActivity[] = Array.from(playerActivity.entries())
        .map(([address, stats]) => ({
          address,
          ...stats
        }))
        .sort((a, b) => {
          // Sort by total amount spent first, then by activity recency
          if (b.totalAmountSpent !== a.totalAmountSpent) {
            return b.totalAmountSpent - a.totalAmountSpent
          }
          return b.lastActivityTimestamp - a.lastActivityTimestamp
        })
        .slice(0, limit)

      return activity
    },
    staleTime: 300000, // 5 minutes - only refetch when truly stale
    refetchInterval: false // Disable polling - use event-driven updates
  })
}

// Hook for current round data from Graph (replaces contract polling)
export function useCurrentRound() {
  return useQuery({
    queryKey: ['currentRound'],
    queryFn: async () => {
      if (!graphqlClient) {
        throw new Error("Subgraph not available.")
      }

      const data = await graphqlClient.request<{
        roundStarteds: Array<{
          roundIndex: string
          pot: string
          startTime: string
          endTime: string
          blockTimestamp: string
        }>
        keyBoughts: Array<{
          newPrice: string
          blockTimestamp: string
        }>
      }>(GET_CURRENT_ROUND_QUERY)

      const latestRound = data.roundStarteds[0]
      const latestPrice = data.keyBoughts[0]

      if (!latestRound) {
        return {
          currentRound: 0,
          pot: "0.0000",
          currentPrice: "0.0100",
          timeLeft: 0,
          endTime: 0
        }
      }

      const endTime = parseInt(latestRound.endTime)
      const timeLeft = Math.max(0, endTime - Math.floor(Date.now() / 1000))

      return {
        currentRound: parseInt(latestRound.roundIndex),
        pot: (parseFloat(latestRound.pot) / 1e6).toFixed(4),
        currentPrice: latestPrice ? (parseFloat(latestPrice.newPrice) / 1e6).toFixed(4) : "0.0100",
        timeLeft,
        endTime
      }
    },
    staleTime: 60000, // 1 minute - reduce frequent updates
    refetchInterval: false // Disable polling - use event-driven updates
  })
}

// Hook for live activity from Graph (replaces contract event watching)
export function useLiveActivity(limit: number = 10) {
  return useQuery({
    queryKey: ['liveActivity', limit],
    queryFn: async () => {
      if (!graphqlClient) {
        throw new Error("Subgraph not available.")
      }

      const data = await graphqlClient.request<{
        keyBoughts: KeyBought[]
      }>(GET_LIVE_ACTIVITY_QUERY, { first: limit })

      return data.keyBoughts.map(purchase => ({
        id: purchase.id,
        address: `${purchase.investor.slice(0, 6)}...${purchase.investor.slice(-4)}`,
        amount: parseFloat(purchase.amount) / 1e6,
        keys: 1, // Each purchase is 1 key
        timestamp: new Date(parseInt(purchase.blockTimestamp) * 1000),
        isLarge: (parseFloat(purchase.amount) / 1e6) >= 1.0,
        txHash: purchase.id.split('-')[0] // Extract transaction hash from ID
      }))
    },
    staleTime: 30000, // 30 seconds - reduce activity polling
    refetchInterval: false // Disable polling - use event-driven updates
  })
}

// Combined hook for the Leaders component
export function useLeaderboards() {
  const winnersQuery = useTopWinners(10)
  const referrersQuery = useTopReferrers(10)
  const activityQuery = usePlayerActivity(20)

  return {
    winners: winnersQuery.data || [],
    referrers: referrersQuery.data || [],
    playerActivity: activityQuery.data || [],
    winnersLoading: winnersQuery.isLoading,
    referrersLoading: referrersQuery.isLoading,
    activityLoading: activityQuery.isLoading,
    winnersError: winnersQuery.error,
    referrersError: referrersQuery.error,
    activityError: activityQuery.error,
    refetchWinners: winnersQuery.refetch,
    refetchReferrers: referrersQuery.refetch,
    refetchActivity: activityQuery.refetch,
  }
}
