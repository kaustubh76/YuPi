'use client'

import { useState, useCallback } from 'react'

export interface ErrorState {
  message: string
  type: 'error' | 'warning' | 'info'
  isRateLimit?: boolean
}

export function useErrorHandler() {
  const [error, setError] = useState<ErrorState | null>(null)
  const [isShowingError, setIsShowingError] = useState(false)

  const handleError = useCallback((err: any) => {
    let errorMessage = 'An unexpected error occurred'
    let errorType: 'error' | 'warning' | 'info' = 'error'
    let isRateLimit = false

    if (err?.code === -32603 || err?.message?.includes('rate limit')) {
      errorMessage = 'Network is busy. Please wait a moment and try again.'
      errorType = 'warning'
      isRateLimit = true
    } else if (err?.message?.includes('User rejected')) {
      errorMessage = 'Transaction was cancelled'
      errorType = 'info'
    } else if (err?.message?.includes('insufficient funds')) {
      errorMessage = 'Insufficient funds for transaction'
      errorType = 'error'
    } else if (err?.message?.includes('Invalid')) {
      errorMessage = err.message
      errorType = 'error'
    } else if (err?.message) {
      errorMessage = err.message
    }

    setError({ message: errorMessage, type: errorType, isRateLimit })
    setIsShowingError(true)

    // Auto-hide info messages after 3 seconds
    if (errorType === 'info') {
      setTimeout(() => {
        setIsShowingError(false)
      }, 3000)
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
    setIsShowingError(false)
  }, [])

  return {
    error,
    isShowingError,
    handleError,
    clearError
  }
}