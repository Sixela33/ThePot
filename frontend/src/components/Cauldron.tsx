"use client"

import { motion } from "framer-motion"
import FallingCoin from "./FallingCoin"
import { useState } from "react"

interface CauldronProps {
  triggerAnimation?: boolean
  onAnimationComplete?: () => void
}

export default function Cauldron({ triggerAnimation = false, onAnimationComplete }: CauldronProps) {
  const [showPotAnimation, setShowPotAnimation] = useState(false)

  // Use the FallingCoin's onComplete callback to trigger pot animation
  const handleCoinAnimationComplete = () => {
    setShowPotAnimation(true)
    // Call the parent's callback after both animations
    setTimeout(() => {
      onAnimationComplete?.()
      setShowPotAnimation(false) // Reset for next time
    }, 600) // Match the pot animation duration
  }

  return (
    <div className="flex justify-center items-center py-8 relative">
      {/* Single Falling Coin - Behind cauldron */}
      {triggerAnimation && (
        <FallingCoin
          startX={50}
          onComplete={handleCoinAnimationComplete}
        />
      )}
      
      {/* Cauldron Image - In front */}
      <motion.img 
        src="/cauldron.png" 
        alt="Cauldron" 
        className="w-56 h-56 rounded-full relative z-10"
        animate={showPotAnimation ? {
          scale: [1, 1.05, 1],
          rotate: [0, -2, 2, 0]
        } : {}}
        transition={{ duration: 0.6 }}
      />
    </div>
  )
}