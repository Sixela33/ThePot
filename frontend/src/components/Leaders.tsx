"use client"

import { motion } from "framer-motion"
import { useEffect, useState } from "react"
import { Trophy, Crown, Medal, Award, Users } from "lucide-react"
import { useLeaderboards } from "@/hooks/use-thegraph"

const shortAddr = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`

// Custom PlayerDisplay component for leaderboard
function PlayerDisplay({ 
  address, 
  className = "font-mono text-sm text-gray-900"
}: { 
  address: string
  className?: string
}) {
  const displayName = shortAddr(address)

  // Profile picture size classes
  const pictureSize = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8', 
    lg: 'w-12 h-12'
  }['sm']

  return (
    <div 
      className={`flex items-center gap-2 ${className}`}
    >
      <span>
        {displayName}
      </span>
    </div>
  )
}

export default function Leaders() {
  const [activeSubTab, setActiveSubTab] = useState<"current" | "winners">("current")
  const { 
    winners, 
    referrers, 
    winnersLoading, 
    referrersLoading, 
    winnersError, 
    referrersError
  } = useLeaderboards()

  // Format time ago
  const timeAgo = (timestamp: number) => {
    const now = Math.floor(Date.now() / 1000)
    const diff = now - timestamp
    
    if (diff < 60) return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
    return `${Math.floor(diff / 86400)}d ago`
  }

  return (
    <div className="px-4 py-6 bg-white">
      {/* Sub Tabs */}
      <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
        <button
          onClick={() => setActiveSubTab("current")}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
            activeSubTab === "current" ? "bg-amber-500 text-white shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Trophy className="w-4 h-4" />
          Top Winners
        </button>
        <button
          onClick={() => setActiveSubTab("winners")}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
            activeSubTab === "winners" ? "bg-amber-500 text-white shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Crown className="w-4 h-4" />
          Top Referrers
        </button>
      </div>

      {activeSubTab === "current" ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Top Winners
            </h2>
          </div>
          
          {winnersError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">Failed to load winners data. Please try refreshing.</p>
            </div>
          )}
          
          {winnersLoading ? (
            <div className="p-4 text-center text-gray-500">Loading winners...</div>
          ) : winners.length === 0 ? (
            <div className="p-4 text-center text-gray-500">No winners yet</div>
          ) : (
            winners.map((winner, index) => (
              <motion.div
                key={winner.address}
                className={`p-4 rounded-lg border ${
                  winner.rank <= 3
                    ? "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200"
                    : "bg-gray-50 border-gray-200"
                }`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="text-amber-600">
                      {winner.rank === 1 ? (
                        <Trophy className="w-6 h-6" />
                      ) : winner.rank === 2 ? (
                        <Medal className="w-6 h-6" />
                      ) : winner.rank === 3 ? (
                        <Award className="w-6 h-6" />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center text-xs font-bold text-gray-600">
                          {winner.rank}
                        </div>
                      )}
                    </div>
                    <div>
                      <PlayerDisplay
                        address={winner.address}
                        className="font-mono text-sm text-gray-900"
                      />
                      <div className="text-xs text-gray-500 flex items-center gap-2">
                        <div className="text-xs text-gray-500">{winner.winCount} wins</div>
                        <span>•</span>
                        <span>Last: {timeAgo(winner.lastWinTimestamp)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-amber-600">{winner.totalWinnings.toFixed(4)} USDC</div>
                    <div className="text-sm text-gray-700">
                      Round #{winner.lastWinRound}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Crown className="w-5 h-5" />
              Top Referrers
            </h2>
          </div>

          {referrersError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">Failed to load referrers data. Please try refreshing.</p>
            </div>
          )}

          {referrersLoading ? (
            <div className="p-4 text-center text-gray-500">Loading referrers...</div>
          ) : referrers.length === 0 ? (
            <div className="p-4 text-center text-gray-500">No referrers yet</div>
          ) : (
            referrers.map((referrer, index) => (
              <motion.div
                key={referrer.address}
                className={`p-4 rounded-lg border ${
                  referrer.rank <= 3
                    ? "bg-gradient-to-r from-green-50 to-emerald-50 border-green-200"
                    : "bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200"
                }`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={referrer.rank <= 3 ? "text-green-600" : "text-blue-600"}>
                      {referrer.rank === 1 ? (
                        <Crown className="w-6 h-6" />
                      ) : referrer.rank === 2 ? (
                        <Users className="w-6 h-6" />
                      ) : referrer.rank === 3 ? (
                        <Award className="w-6 h-6" />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center text-xs font-bold text-gray-600">
                          {referrer.rank}
                        </div>
                      )}
                    </div>
                    <div>
                      <PlayerDisplay
                        address={referrer.address}
                        className="font-mono text-sm text-gray-900"
                      />
                      <div className="text-xs text-gray-500 flex items-center gap-2">
                        <span>{referrer.referralCount} referrals</span>
                        <span>•</span>
                        <span>Last: {timeAgo(referrer.lastReferralTimestamp)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-semibold ${referrer.rank <= 3 ? "text-green-600" : "text-blue-600"}`}>
                      {referrer.totalReferralAmount.toFixed(4)} USDC
                    </div>
                    <div className="text-sm text-gray-700">
                      Total Referred
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </motion.div>
      )}
    </div>
  )
}