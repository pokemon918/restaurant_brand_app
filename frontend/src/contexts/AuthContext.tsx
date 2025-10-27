'use client'

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react'
import { createClient, User as SupabaseUser } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

interface User {
  id: string
  email: string
  username?: string
  brand_image_url?: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  hasBrand: boolean | null
  signUp: (email: string, password: string, username: string, brandImage?: File) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
  checkBrandStatus: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasBrand, setHasBrand] = useState<boolean | null>(null)

  const checkBrandStatus = useCallback(async () => {
    if (!user) {
      setHasBrand(null)
      return
    }

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        setHasBrand(null)
        return
      }

      console.log('Checking brand status for user:', user.id)
      const response = await fetch('http://localhost:8000/brand/check', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        console.log('Brand check response:', data)
        setHasBrand(data.has_brand)
      } else {
        console.log('Brand check failed:', response.status)
        setHasBrand(false)
      }
    } catch (error) {
      console.error('Error checking brand status:', error)
      setHasBrand(false)
    }
  }, [user])

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email!,
          username: session.user.user_metadata?.username,
          brand_image_url: session.user.user_metadata?.brand_image_url
        })
      } else {
        setHasBrand(null)
      }
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email!,
            username: session.user.user_metadata?.username,
            brand_image_url: session.user.user_metadata?.brand_image_url
          })
        } else {
          setUser(null)
          setHasBrand(null)
        }
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  // Separate effect to check brand status when user changes
  useEffect(() => {
    if (user) {
      // Add timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        console.log('Brand check timeout - setting hasBrand to false')
        setHasBrand(false)
      }, 10000) // 10 second timeout

      checkBrandStatus().finally(() => {
        clearTimeout(timeoutId)
      })
    } else {
      setHasBrand(null)
    }
  }, [user?.id, checkBrandStatus])

  const signUp = async (email: string, password: string, username: string, brandImage?: File) => {
    try {
      let brandImageUrl = null
      
      // Upload brand image if provided
      if (brandImage) {
        try {
          const fileExt = brandImage.name.split('.').pop()
          const fileName = `${Date.now()}.${fileExt}`
          const { data, error } = await supabase.storage
            .from('brand-images')
            .upload(fileName, brandImage)
          
      if (error) {
        console.error('Storage upload error:', error)
        // If bucket doesn't exist or RLS policy issue, continue without image
        if (error.message.includes('bucket') || 
            error.message.includes('not found') || 
            error.message.includes('row-level security') ||
            error.message.includes('policy')) {
          console.warn('Storage access issue. Continuing without image upload.')
        } else {
          throw error
        }
      } else {
            const { data: { publicUrl } } = supabase.storage
              .from('brand-images')
              .getPublicUrl(fileName)
            
            brandImageUrl = publicUrl
          }
        } catch (storageError: any) {
          console.warn('Failed to upload brand image:', storageError.message)
          // Continue registration without image
        }
      }

      // Create user with Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username,
            brand_image_url: brandImageUrl
          }
        }
      })

      if (error) throw error
      
      // User will be set automatically via onAuthStateChange
    } catch (error: any) {
      throw new Error(error.message || 'Registration failed')
    }
  }

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) throw error
      
      // User will be set automatically via onAuthStateChange
    } catch (error: any) {
      throw new Error(error.message || 'Login failed')
    }
  }

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      // User will be cleared automatically via onAuthStateChange
    } catch (error: any) {
      throw new Error(error.message || 'Logout failed')
    }
  }

  const refreshUser = async () => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      if (currentUser) {
        setUser({
          id: currentUser.id,
          email: currentUser.email!,
          username: currentUser.user_metadata?.username,
          brand_image_url: currentUser.user_metadata?.brand_image_url
        })
      }
    } catch (error) {
      console.error('Error refreshing user:', error)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, hasBrand, signUp, signIn, signOut, refreshUser, checkBrandStatus }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
