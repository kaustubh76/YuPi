'use client'

import { useAccount, useChainId, useSwitchChain } from 'wagmi'
import { sepolia } from 'viem/chains'

export function NetworkValidation({ children }: { children: React.ReactNode }) {
  const { isConnected } = useAccount()
  const chainId = useChainId()
  const { switchChain } = useSwitchChain()

  const isCorrectNetwork = chainId === sepolia.id

  const handleSwitchNetwork = () => {
    switchChain({ chainId: sepolia.id })
  }

  // If not connected, show the app normally
  if (!isConnected) {
    return <>{children}</>
  }

  // If connected but on wrong network, show network switch UI
  if (!isCorrectNetwork) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="mb-6">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Wrong Network Detected</h2>
            <p className="text-gray-600 mb-6">
              This application only works on <strong>Sepolia Testnet</strong>. 
              Please switch your wallet to the correct network to continue.
            </p>
          </div>
          
          <div className="space-y-4">
            <button
              onClick={handleSwitchNetwork}
              className="w-full bg-blue-500 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-600 transition-colors"
            >
              Switch to Sepolia Testnet
            </button>
            
            <div className="text-sm text-gray-500">
              <p><strong>Network:</strong> Sepolia Testnet</p>
              <p><strong>Chain ID:</strong> {sepolia.id}</p>
              <p><strong>Currency:</strong> ETH</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // If connected and on correct network, show the app
  return <>{children}</>
}