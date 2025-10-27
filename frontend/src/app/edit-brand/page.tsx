'use client'

import { useEffect, useState } from 'react'
import BrandOnboarding from '@/components/BrandOnboarding'

export default function EditBrandPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleComplete = () => {
    window.location.href = '/'
  }

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    )
  }

  return <BrandOnboarding onComplete={handleComplete} />
}
