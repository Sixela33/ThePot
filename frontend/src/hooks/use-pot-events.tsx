"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { publicClient } from "@/lib/blockchain";
import THE_POT_ABI from "@/lib/abis/ThePot.json";

export function usePotEvents() {
  const queryClient = useQueryClient();
  const startBlockRef = useRef<bigint | null>(null);
  const initializedRef = useRef(false);
  const unwatchRefs = useRef<Array<() => void>>([]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const setupEventListeners = async () => {
      // Get the current block number when component mounts (starting point)
      const startBlock = await publicClient.getBlockNumber();
      startBlockRef.current = startBlock;
      console.log("Starting event listeners from block:", startBlock);


      // Watch for new KeyBought events from now on
      const unwatch = publicClient.watchContractEvent({
        address: process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`,
        abi: THE_POT_ABI.abi,
        eventName: "KeyBought",
        onLogs: (logs) => {
          console.log("KeyBought event detected:", logs);
          // Invalidate queries to refresh the data
          queryClient.invalidateQueries({ queryKey: ["currentRound"] });
          queryClient.invalidateQueries({ queryKey: ["round"] });
        },
      });

      // Also watch for RoundFinalized events to refresh when rounds end
      const unwatchFinalized = publicClient.watchContractEvent({
        address: process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`,
        abi: THE_POT_ABI.abi,
        eventName: "RoundFinalized",
        onLogs: (logs) => {
          console.log("RoundFinalized event detected:", logs);
          queryClient.invalidateQueries({ queryKey: ["currentRound"] });
          queryClient.invalidateQueries({ queryKey: ["round"] });
          // Also refetch immediately for better UX
          queryClient.refetchQueries({ queryKey: ["currentRound"] });
          queryClient.refetchQueries({ queryKey: ["round"] });
        },
      });

      // Store unwatch functions
      unwatchRefs.current = [unwatch, unwatchFinalized];
    };

    setupEventListeners();

    // Cleanup on unmount
    return () => {
      unwatchRefs.current.forEach((unwatch) => unwatch());
      unwatchRefs.current = [];
      initializedRef.current = false;
    };
  }, [queryClient]);
}

