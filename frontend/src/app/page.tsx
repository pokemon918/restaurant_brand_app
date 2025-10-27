'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import LoginForm from '@/components/LoginForm'
import RegisterForm from '@/components/RegisterForm'
import Dashboard from '@/components/Dashboard'
import Header from '@/components/Header'

export default function Home() {
  const { user, loading } = useAuth()
  const [isLogin, setIsLogin] = useState(true)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Restaurant Brand App
            </h1>
            <p className="text-gray-600">
              AI-powered brand management for restaurants
            </p>
          </div>
          
          <div className="card">
            <div className="flex mb-6">
              <button
                onClick={() => setIsLogin(true)}
                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                  isLogin ? 'tab-active' : 'tab-inactive'
                }`}
              >
                Login
              </button>
              <button
                onClick={() => setIsLogin(false)}
                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                  !isLogin ? 'tab-active' : 'tab-inactive'
                }`}
              >
                Register
              </button>
            </div>
            
            {isLogin ? <LoginForm /> : <RegisterForm />}
          </div>
        </div>
      </div>
    )
  }

  // Show main app for authenticated users (login goes straight to app)
  if (user) {
    return (
      <div className="min-h-screen">
        <Header />
        <Dashboard />
      </div>
    )
  }

  // Loading state while checking auth
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
    </div>
  )
}
