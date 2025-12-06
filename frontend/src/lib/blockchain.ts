import { createPublicClient, createWalletClient, http } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { baseSepolia } from 'viem/chains'
import THE_POT_ABI  from '@/lib/abis/ThePot.json'
import { RoundData } from './types'
import { generatePrivateKey } from 'viem/accounts'
import USDC_ABI  from '@/lib/abis/USDC.json'

const network = baseSepolia

const walletClient = createWalletClient({
    account: privateKeyToAccount(generatePrivateKey()),
    chain: network, 
    transport: http(), 
}) 

export const publicClient = createPublicClient({
    chain: network,
    transport: http(),
})

export async function investInThePot(referrer: string, potSize: bigint) {
    console.log(walletClient.account.address, process.env.NEXT_PUBLIC_THE_POT_ADDRESS)

    const allowance = await publicClient.readContract({
        abi: USDC_ABI.abi,
        address: process.env.NEXT_PUBLIC_USDC_ADDRESS! as `0x${string}`,
        functionName: "allowance",
        args: [walletClient.account.address, process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`],
    }) as bigint

    if (allowance < potSize) {
        await walletClient.writeContract({
            address: process.env.NEXT_PUBLIC_USDC_ADDRESS! as `0x${string}`,
            abi: USDC_ABI.abi,
            functionName: "approve",
            args: [process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`, potSize],
        })
    }

    const tx = await walletClient.writeContract({
        address: process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`,
        abi: THE_POT_ABI.abi,
        functionName: 'buyKey',
        args: [referrer],
    })

    return tx
}

export async function getCurrentRound() {
    return await publicClient.readContract({
        abi: THE_POT_ABI.abi,
        address: process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`,
        functionName: "currentRound",
    }) as bigint
}

export async function getContractState(currentRound: bigint): Promise<RoundData> {
    const result = await publicClient.readContract({
        abi: THE_POT_ABI.abi,
        address: process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`,
        functionName: "rounds",
        args: currentRound ? [currentRound] : undefined,
    }) as any

    // Transform the array-like response to RoundData structure
    return {
        pot: result[0],
        keysUsed: result[1],
        price: result[2],
        startTime: result[3],
        endTime: result[4],
        winner: result[5] as `0x${string}`,
        lastBuyer: result[6] as `0x${string}`,
        status: result[7],
        startBlock: result[8],
    }
}

export const getMyDividends = async (): Promise<{
    playerDividends: bigint,
    referralDividends: bigint,
    winDividends: bigint,
}> => {
    return await publicClient.readContract({
        abi: THE_POT_ABI.abi,
        address: process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`,
        functionName: "myDividends",
    }) as any
}

export const claimDividends = async () => {
    return await walletClient.writeContract({
        address: process.env.NEXT_PUBLIC_THE_POT_ADDRESS! as `0x${string}`,
        abi: THE_POT_ABI.abi,
        functionName: "claimDividends",
        args: [],
    })
}