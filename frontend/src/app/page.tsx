"use client";
import Cauldron from "@/components/Cauldron";
import { getContractState, getCurrentRound, investInThePot } from "@/lib/blockchain";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { ZeroAddress } from "ethers";
import { usePotEvents } from "@/hooks/use-pot-events";

export default function Home() {
  const [showAnimation, setShowAnimation] = useState(false);
  
  usePotEvents();

  // Start listening to contract events

  const { data: currentRound } = useQuery({
    queryKey: ['currentRound'],
    queryFn: () => getCurrentRound(),
    refetchInterval: 30000, // Refetch every 30 seconds as backup
  })

  console.log({currentRound})

  const { data: round } = useQuery({
    queryKey: ['round', Number(currentRound)],
    queryFn: () => getContractState(currentRound as bigint),
    enabled: !!currentRound,
    refetchInterval: 30000, // Refetch every 30 seconds as backup
  })

  const handleCauldronClick = () => {
    setShowAnimation(true);
    handleBuyKey();
  };

  const handleAnimationComplete = () => {
    setShowAnimation(false);
  };

  console.log(round);

  function formatTimeLeft(endTime: bigint) {
    const timeLeft = Number(endTime) - new Date().getTime() / 1000;
    return `${Math.floor(timeLeft / 3600)}h ${Math.floor((timeLeft % 3600) / 60)}m ${Math.floor(timeLeft % 60)}s`;
  }

  function handleBuyKey() {
    investInThePot(ZeroAddress, round?.price as bigint);
  }

  return (
    <div>
      <main>
        <Card>
          <CardContent>
            <p>TimeLeft: {formatTimeLeft(round?.endTime as bigint)}</p>
          </CardContent>
        </Card>
        <p>{round?.lastBuyer}</p>
        <div onClick={handleCauldronClick} >
          <Cauldron triggerAnimation={showAnimation} onAnimationComplete={handleAnimationComplete}/>
          <div>
            <p>Current Round: {currentRound}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
