"use client"

import { claimDividends, getMyDividends } from "@/lib/blockchain"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { DollarSign, Loader2, Wallet } from "lucide-react"
import { useState } from "react"

import { formatUnits } from "viem"

export default function Earnings() {

  const queryClient = useQueryClient()

  const { data: dividends, isLoading } = useQuery({
    queryKey: ['dividends'],
    queryFn: () => getMyDividends(),
  })

  const {mutate: claimDividendsFunc}= useMutation({
    mutationFn: () => claimDividends(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dividends'] })
    },
    onError: (error) => {
      console.error(error)
    }
  })

  const [isWithdrawing, setIsWithdrawing] = useState(false)

  const handleWithdraw = async () => {
    try {
      setIsWithdrawing(true)
      claimDividendsFunc()
      // Reset after a short delay to allow transaction to be submitted
      setTimeout(() => setIsWithdrawing(false), 1000)
    } catch (error) {
      setIsWithdrawing(false)
      // Error handling is done in the contract hook
    }
  }

  if (!dividends || isLoading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-6 h-6 animate-spin" /></div>

  return (
    <div className="px-4 py-6 space-y-6 bg-white">
      <h2 className="text-2xl font-bold text-center text-gray-900 flex items-center justify-center gap-2">
        <DollarSign className="w-6 h-6 text-amber-600" />
        My Earnings
      </h2>

      {/* Available Dividends */}
      <motion.div
        className="bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 rounded-lg p-6"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-center">
          <div className="text-sm text-gray-600 mb-2">Available to Withdraw</div>
          <div className="text-3xl font-bold text-emerald-600 mb-4">{Number(formatUnits(dividends?.playerDividends as bigint, 6)).toFixed(2)} USDC</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-gray-700 mb-4">
            <div className="flex items-center justify-between bg-white/70 border border-emerald-200 rounded-md px-3 py-2">
              <span>Player</span>
              <span className="font-semibold">{Number(formatUnits(dividends?.playerDividends as bigint, 6)).toFixed(2)} USDC</span>
            </div>
            <div className="flex items-center justify-between bg-white/70 border border-emerald-200 rounded-md px-3 py-2">
              <span>Referral</span>
              <span className="font-semibold">{Number(formatUnits(dividends?.referralDividends as bigint, 6)).toFixed(2)} USDC</span>
            </div>
            <div className="flex items-center justify-between bg-white/70 border border-emerald-200 rounded-md px-3 py-2">
              <span>Wins</span>
              <span className="font-semibold">{Number(formatUnits(dividends?.winDividends as bigint, 6)).toFixed(2)} USDC</span>
            </div>
          </div>
          <motion.button
            onClick={handleWithdraw}
            disabled={isWithdrawing || isLoading || (dividends?.playerDividends as bigint) <= 0}
            className={`w-full font-bold py-3 rounded-lg disabled:opacity-50 flex items-center justify-center gap-2 transition-all duration-300 ${
              isLoading || isWithdrawing
                ? "bg-gray-400 cursor-not-allowed text-gray-200"
                : "bg-gradient-to-r from-emerald-500 to-green-500 text-white hover:from-emerald-600 hover:to-green-600 hover:shadow-emerald-200"
            }`}
            whileTap={{ scale: isLoading || isWithdrawing ? 1 : 0.98 }}
            whileHover={{ scale: isLoading || isWithdrawing ? 1 : 1.02 }}
          >
            {isLoading || isWithdrawing ? (
              <>
                <motion.div
                  className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                />
                Withdrawing...
              </>
            ) : (
              <>
                <Wallet className="w-4 h-4" />
                Withdraw Dividends
              </>
            )}
          </motion.button>
        </div>
      </motion.div>

      {/* Earnings Breakdown
      <div className="grid grid-cols-2 gap-4">
        <motion.div
          className="bg-gray-50 border border-gray-200 rounded-lg p-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="text-sm text-gray-600 mb-1">Total Earned</div>
          <div className="text-xl font-bold text-gray-900">{earnings.totalEarned.toFixed(3)} USDC</div>
        </motion.div>

        <motion.div
          className="bg-amber-50 border border-amber-200 rounded-lg p-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="text-sm text-gray-600 mb-1">Today's Earnings</div>
          <div className="text-xl font-bold text-amber-600">{earnings.todayEarnings.toFixed(4)} USDC</div>
        </motion.div>
      </div>
       */}

      {/* Referral Earnings 
      <motion.div
        className="bg-purple-50 border border-purple-200 rounded-lg p-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="flex justify-between items-center">
          <div>
            <div className="text-sm text-gray-600">Referral Earnings</div>
            <div className="text-lg font-bold text-purple-600">{referralUsdc.toFixed(6)} USDC</div>
          </div>
          <Users className="w-6 h-6 text-purple-600" />
        </div>
      </motion.div>
      */}

      {/* Dividend Stats 
      <motion.div
        className="bg-gray-50 border border-gray-200 rounded-lg p-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-900">
          <BarChart3 className="w-5 h-5 text-amber-600" />
          Dividend Stats
        </h3>

        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-600">My Keys</span>
            <span className="font-semibold text-gray-900">{earnings.myKeys}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">My Share of Pool</span>
            <span className="font-semibold text-amber-600">{earnings.mySharePercentage}%</span>
          </div>

          <div className="pt-3 border-t border-gray-200">
            <div className="text-xs text-gray-600 leading-relaxed flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <span>
                <strong>How dividends work:</strong> You earn 10% of every key purchase proportional to your share of
                total keys. More keys = higher percentage of each purchase!
              </span>
            </div>
          </div>
        </div>
      </motion.div>
      */}

      {/* Earnings History
      <motion.div
        className="bg-gray-50 border border-gray-200 rounded-lg p-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-900">
          <History className="w-5 h-5 text-amber-600" />
          Recent Earnings
        </h3>

        <div className="space-y-2">
          {[
            { time: "2 min ago", amount: 0.0023, from: "Key purchase" },
            { time: "15 min ago", amount: 0.0156, from: "Key purchase" },
            { time: "1 hour ago", amount: 0.0089, from: "Referral bonus" },
            { time: "3 hours ago", amount: 0.0034, from: "Key purchase" },
          ].map((earning, index) => (
            <div key={index} className="flex justify-between items-center py-2">
              <div>
                <div className="text-sm text-gray-700">{earning.from}</div>
                <div className="text-xs text-gray-500">{earning.time}</div>
              </div>
              <div className="text-emerald-600 font-semibold">+{earning.amount.toFixed(4)} USDC</div>
            </div>
          ))}
        </div>
      </motion.div>
      */}
    </div>
  )
}
