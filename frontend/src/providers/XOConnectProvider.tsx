'use client';
import { ethers } from 'ethers';
import React, { createContext, useContext } from 'react';
// import { useQuery } from '@tanstack/react-query';
// import { XOConnectProvider, XOConnect } from "xo-connect";

interface XOConnectContextType {
    provider: ethers.Provider;
}

const XOConnectContext = createContext<XOConnectContextType | undefined>(undefined);

export async function XOConnectProviderComponent({ children }: { children: React.ReactNode }) {
    const provider = new ethers.AbstractProvider();
    // const client = await XOConnect.getClient();

    return (
        <XOConnectContext.Provider value={{ provider }}>
            {children}
        </XOConnectContext.Provider>
    );
}

export function useXOConnect() {
    const context = useContext(XOConnectContext);
    if (!context) {
        throw new Error('useXOConnect must be used within XOConnectProvider');
    }
    return context;
}