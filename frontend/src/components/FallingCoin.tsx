"use client"

import { motion } from "framer-motion"

interface FallingCoinProps {
  onComplete?: () => void
  startX: number
}

export default function FallingCoin({ onComplete, startX }: FallingCoinProps) {
  return (
    <motion.div
      className="absolute z-0 pointer-events-none"
      initial={{ 
        x: `${startX}%`, 
        y: -150, 
        scale: 1,
        opacity: 1 
      }}
      animate={{ 
        x: `${startX}%`,
        y: 0, 
        scale: 0.8,
        opacity: 0 
      }}
      transition={{ 
        duration: 1.5, 
        scale: { delay: 1.2 },
        opacity: { delay: 1.2 }
      }}
      onAnimationComplete={onComplete}
    >
      <div className="relative">
        
        <img src="/moneda.png" alt="Coin" className="w-16 h-16" />
        
        {/* Particle trail effect */}
        <motion.div
          className="absolute -top-1 -left-1 w-2 h-2 bg-yellow-400 rounded-full"
          animate={{
            scale: [1, 0, 1],
            opacity: [0.8, 0, 0.8]
          }}
          transition={{
            duration: 0.5,
            repeat: 3,
            ease: "easeInOut"
          }}
        />
        <motion.div
          className="absolute -top-2 left-1 w-1 h-1 bg-yellow-300 rounded-full"
          animate={{
            scale: [1, 0, 1],
            opacity: [0.6, 0, 0.6]
          }}
          transition={{
            duration: 0.7,
            repeat: 2,
            ease: "easeInOut",
            delay: 0.2
          }}
        />
      </div>
    </motion.div>
  )
}
