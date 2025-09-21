'use client'

import { useAccount, useWriteContract, useReadContract } from 'wagmi'
import { CONTRACTS } from './contracts'
import { isAddress } from 'viem'
import { useMemo } from 'react'

// Hook for reading maker details with optimized queries
export function useMakerDetails(makerAddress: string) {
  const isValidAddress = useMemo(() => isAddress(makerAddress), [makerAddress])
  
  const { data: isRegistered, isLoading: isLoadingRegistered, error: registeredError } = useReadContract({
    ...CONTRACTS.MAKER_REGISTRY,
    functionName: 'isMaker',
    args: isValidAddress ? [makerAddress as `0x${string}`] : undefined,
    query: { 
      enabled: isValidAddress,
      staleTime: 1000 * 60 * 2, // 2 minutes
      retry: (failureCount, error: any) => {
        if (error?.code === -32603 || error?.message?.includes('rate limit')) {
          return failureCount < 1 // Only retry once for rate limits
        }
        return failureCount < 2
      }
    }
  })

  const { data: isForeigner, isLoading: isLoadingForeigner } = useReadContract({
    ...CONTRACTS.MAKER_REGISTRY,
    functionName: 's_isForiegner',
    args: isValidAddress ? [makerAddress as `0x${string}`] : undefined,
    query: { 
      enabled: isValidAddress && Boolean(isRegistered),
      staleTime: 1000 * 60 * 2, // 2 minutes
    }
  })

  const { data: upiAddress, isLoading: isLoadingUpi } = useReadContract({
    ...CONTRACTS.MAKER_REGISTRY,
    functionName: 's_upiAddress',
    args: isValidAddress ? [makerAddress as `0x${string}`] : undefined,
    query: { 
      enabled: isValidAddress && Boolean(isRegistered) && isForeigner === false,
      staleTime: 1000 * 60 * 2, // 2 minutes
    }
  })

  const { data: proof, isLoading: isLoadingProof } = useReadContract({
    ...CONTRACTS.MAKER_REGISTRY,
    functionName: 's_proof',
    args: isValidAddress ? [makerAddress as `0x${string}`] : undefined,
    query: { 
      enabled: isValidAddress && Boolean(isRegistered) && isForeigner === true,
      staleTime: 1000 * 60 * 2, // 2 minutes
    }
  })

  return {
    isRegistered: Boolean(isRegistered),
    isForeigner: Boolean(isForeigner),
    identityProof: isForeigner ? (proof as string) : (upiAddress as string),
    isLoading: isLoadingRegistered || isLoadingForeigner || isLoadingUpi || isLoadingProof,
    error: registeredError
  }
}

// Hook for checking resolver status with better caching
export function useResolverStatus(resolverAddress: string) {
  const isValidAddress = useMemo(() => isAddress(resolverAddress), [resolverAddress])

  const { data: isResolver, isLoading, error } = useReadContract({
    ...CONTRACTS.RESOLVER_REGISTRY,
    functionName: 'isResolver',
    args: isValidAddress ? [resolverAddress as `0x${string}`] : undefined,
    query: { 
      enabled: isValidAddress,
      staleTime: 1000 * 60 * 2, // 2 minutes
      retry: (failureCount, error: any) => {
        if (error?.code === -32603 || error?.message?.includes('rate limit')) {
          return failureCount < 1
        }
        return failureCount < 2
      }
    }
  })

  return {
    isResolver: Boolean(isResolver),
    isLoading,
    error
  }
}

// Hook for admin contract operations with better error handling
export function useAdminOperations() {
  const { address } = useAccount()
  const { writeContract, isPending, error, isSuccess, reset } = useWriteContract()

  const handleContractWrite = async (contractCall: () => void) => {
    try {
      reset() // Clear previous errors
      await contractCall()
    } catch (err: any) {
      // Handle rate limiting specifically
      if (err?.code === -32603 || err?.message?.includes('rate limit')) {
        throw new Error('Network is busy. Please wait a moment and try again.')
      }
      throw err
    }
  }

  const registerMaker = async (
    makerAddress: string,
    identityProof: string,
    isForeigner: boolean
  ) => {
    if (!isAddress(makerAddress)) {
      throw new Error('Invalid maker address')
    }

    return handleContractWrite(() => 
      writeContract({
        ...CONTRACTS.MAKER_REGISTRY,
        functionName: 'registerMaker',
        args: [identityProof, makerAddress as `0x${string}`, isForeigner]
      })
    )
  }

  const editMaker = async (
    makerAddress: string,
    newProof: string
  ) => {
    if (!isAddress(makerAddress)) {
      throw new Error('Invalid maker address')
    }

    return handleContractWrite(() =>
      writeContract({
        ...CONTRACTS.MAKER_REGISTRY,
        functionName: 'editMaker',
        args: [makerAddress as `0x${string}`, newProof]
      })
    )
  }

  const deleteMaker = async (makerAddress: string) => {
    if (!isAddress(makerAddress)) {
      throw new Error('Invalid maker address')
    }

    return handleContractWrite(() =>
      writeContract({
        ...CONTRACTS.MAKER_REGISTRY,
        functionName: 'editMaker',
        args: [makerAddress as `0x${string}`, ''] // Empty string deletes the maker
      })
    )
  }

  const addResolver = async (resolverAddress: string) => {
    if (!isAddress(resolverAddress)) {
      throw new Error('Invalid resolver address')
    }

    return handleContractWrite(() =>
      writeContract({
        ...CONTRACTS.RESOLVER_REGISTRY,
        functionName: 'addResolver',
        args: [resolverAddress as `0x${string}`]
      })
    )
  }

  const removeResolver = async (resolverAddress: string) => {
    if (!isAddress(resolverAddress)) {
      throw new Error('Invalid resolver address')
    }

    return handleContractWrite(() =>
      writeContract({
        ...CONTRACTS.RESOLVER_REGISTRY,
        functionName: 'removeResolver',
        args: [resolverAddress as `0x${string}`]
      })
    )
  }

  return {
    registerMaker,
    editMaker,
    deleteMaker,
    addResolver,
    removeResolver,
    isPending,
    error,
    isSuccess,
    reset,
    connectedAddress: address
  }
}