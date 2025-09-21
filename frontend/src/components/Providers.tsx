'use client'

import '@rainbow-me/rainbowkit/styles.css'
import {
  RainbowKitProvider,
  getDefaultConfig,
} from '@rainbow-me/rainbowkit'
import { WagmiProvider } from 'wagmi'
import {
  QueryClientProvider,
  QueryClient,
} from '@tanstack/react-query'
import { defineChain } from 'viem'

// Define Worldchain Sepolia chain using viem's defineChain
export const worldchainSepolia = defineChain({
  id: 4801,
  name: 'Worldchain Sepolia',
  nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://worldchain-sepolia.gateway.tenderly.co'] },
  },
  blockExplorers: {
    default: {
      name: 'Worldscan',
      url: 'https://worldchain-sepolia.explorer.caldera.xyz/',
    },
  },
  testnet: true,
})

const config = getDefaultConfig({
  appName: 'Order Protocol',
  projectId: process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID || 'e0e2f0c4b3d3f5a5b5f6a8b1c4d5e7f9',
  chains: [worldchainSepolia],
  ssr: true,
})

const queryClient = new QueryClient()

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config as any}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}