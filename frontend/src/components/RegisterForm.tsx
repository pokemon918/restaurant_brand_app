'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Save, Image as ImageIcon, Camera } from 'lucide-react'
import toast from 'react-hot-toast'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

export default function RegisterForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [username, setUsername] = useState('')
  const [brandImage, setBrandImage] = useState<File | null>(null)
  const [brandPrompt, setBrandPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [newBrandImage, setNewBrandImage] = useState<File | null>(null)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [currentStep, setCurrentStep] = useState<'register' | 'brand'>('register')
  const { signUp } = useAuth()

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp']
    },
    maxFiles: 1,
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0]
        setNewBrandImage(file)
        setPreviewImage(URL.createObjectURL(file))
      }
    }
  })

  const uploadBrandImage = async (imageFile: File) => {
    try {
      setUploadingImage(true)
      const fileExt = imageFile.name.split('.').pop()
      const fileName = `${Date.now()}.${fileExt}`
      
      const { data, error } = await supabase.storage
        .from('brand-images')
        .upload(fileName, imageFile)
      
      if (error) {
        console.error('Storage upload error:', error)
        throw new Error('Failed to upload image')
      }
      
      const { data: { publicUrl } } = supabase.storage
        .from('brand-images')
        .getPublicUrl(fileName)
      
      return publicUrl
    } catch (error) {
      console.error('Upload error:', error)
      throw error
    } finally {
      setUploadingImage(false)
    }
  }

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate passwords match
    if (password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    // Validate password length
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters long')
      return
    }
    
    setLoading(true)

    try {
      await signUp(email, password, username, brandImage || undefined)
      toast.success('Account created successfully!')
      // Move to brand definition step
      setCurrentStep('brand')
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSkip = async () => {
    setSaving(true)
    try {
      // Just sign out and go to login page without creating brand
      await supabase.auth.signOut()
      toast.success('You can define your brand later!')
      window.location.href = '/'
    } catch (error: any) {
      toast.error(error.message || 'Failed to skip')
    } finally {
      setSaving(false)
    }
  }

  const handleBrandSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      let brandImageUrl = null

      // Upload new brand image if provided
      if (newBrandImage) {
        try {
          brandImageUrl = await uploadBrandImage(newBrandImage)
          toast.success('Brand image uploaded successfully!')
        } catch (error) {
          toast.error('Failed to upload brand image, but brand description will be saved')
        }
      }

      // Save brand prompt to backend
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        throw new Error('No authentication token found')
      }

      const formData = new FormData()
      formData.append('brand_prompt', brandPrompt || 'No brand description provided yet.')

      const response = await fetch('http://localhost:8000/brand/create', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: formData
      })

      if (!response.ok) {
        throw new Error('Failed to create brand')
      }

      toast.success('Brand created successfully!')
      window.location.reload()
      
    } catch (error: any) {
      toast.error(error.message || 'Failed to create brand')
    } finally {
      setSaving(false)
    }
  }

  // Show brand definition step after successful registration
  if (currentStep === 'brand') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <div className="max-w-4xl w-full">
          <div className="card">
            <div className="space-y-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Brand Definition</h3>
                <p className="text-gray-600">
                  Define your restaurant's brand style and personality. This will be used to generate consistent content.
                </p>
              </div>

              {/* New Brand Image Preview */}
              {previewImage && (
                <div className="bg-green-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">New Brand Image Preview</h4>
                  <div className="flex items-center space-x-4">
                    <img
                      src={previewImage}
                      alt="New Brand Preview"
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-2">
                        This will be your brand reference image.
                      </p>
                      <button
                        onClick={() => {
                          setNewBrandImage(null)
                          setPreviewImage(null)
                        }}
                        className="text-red-500 hover:text-red-700 text-sm flex items-center space-x-1"
                      >
                        <X className="h-4 w-4" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Brand Prompt Form */}
              <form onSubmit={handleBrandSubmit} className="space-y-4">
                <div>
                  <label htmlFor="brand-prompt" className="block text-sm font-medium text-gray-700 mb-2">
                    Brand Style Description
                  </label>
                  <textarea
                    id="brand-prompt"
                    value={brandPrompt}
                    onChange={(e) => setBrandPrompt(e.target.value)}
                    placeholder="Describe your restaurant's brand style... For example: 'Modern, minimalist aesthetic with warm lighting. Focus on fresh, organic ingredients. Color palette: earth tones with pops of green. Photography style: clean, bright, natural lighting. Tone: friendly, approachable, professional.'"
                    className="input-field min-h-[120px] resize-none"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Be specific about colors, photography style, tone, and visual elements that represent your brand.
                  </p>
                </div>

                {/* Brand Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload Brand Image (Optional)
                  </label>
                  <div
                    {...getRootProps()}
                    className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                      isDragActive
                        ? 'border-primary-500 bg-primary-50'
                        : newBrandImage
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input {...getInputProps()} />
                    {newBrandImage ? (
                      <div className="flex items-center justify-center space-x-2">
                        <span className="text-green-600 font-medium">{newBrandImage.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setNewBrandImage(null)
                            setPreviewImage(null)
                          }}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center space-y-2">
                        <Camera className="h-8 w-8 text-gray-400" />
                        <p className="text-sm text-gray-600">
                          {isDragActive
                            ? 'Drop the image here...'
                            : 'Drag & drop your brand image here, or click to select'}
                        </p>
                        <p className="text-xs text-gray-500">
                          This will be your brand reference image (optional)
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setCurrentStep('register')}
                    className="text-gray-600 hover:text-gray-800 text-sm font-medium"
                  >
                    ← Back to Registration
                  </button>
                  
                  <div className="flex items-center space-x-4">
                    <button
                      type="button"
                      onClick={handleSkip}
                      disabled={saving}
                      className="text-gray-600 hover:text-gray-800 disabled:opacity-50 text-sm font-medium"
                    >
                      {saving ? 'Skipping...' : 'Skip for now'}
                    </button>
                    <button
                      type="submit"
                      disabled={saving || uploadingImage}
                      className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {saving || uploadingImage ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          {uploadingImage ? 'Uploading...' : 'Saving...'}
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Create My Brand
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>

              {/* Brand Guidelines */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Brand Guidelines</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Include your color palette and preferred tones</li>
                  <li>• Describe your photography style (bright, moody, natural, etc.)</li>
                  <li>• Define your brand personality (professional, casual, luxury, etc.)</li>
                  <li>• Mention any specific visual elements or themes</li>
                  <li>• Include your target audience and messaging tone</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleRegisterSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-field"
          required
        />
      </div>

      <div>
        <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
          Username
        </label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="input-field"
          required
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
          Password
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`input-field ${password.length > 0 && password.length < 6 ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
          required
          minLength={6}
        />
        {password.length > 0 && password.length < 6 && (
          <p className="text-red-500 text-sm mt-1">Password must be at least 6 characters long</p>
        )}
      </div>

      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
          Confirm Password
        </label>
        <input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className={`input-field ${password !== confirmPassword && confirmPassword ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
          required
          minLength={6}
        />
        {password !== confirmPassword && confirmPassword && (
          <p className="text-red-500 text-sm mt-1">Passwords do not match</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Brand Image (Optional)
        </label>
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-primary-500 bg-primary-50'
              : brandImage
              ? 'border-green-500 bg-green-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <input {...getInputProps()} />
          {brandImage ? (
            <div className="flex items-center justify-center space-x-2">
              <span className="text-green-600 font-medium">{brandImage.name}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setBrandImage(null)
                }}
                className="text-red-500 hover:text-red-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-2">
              <Upload className="h-8 w-8 text-gray-400" />
              <p className="text-sm text-gray-600">
                {isDragActive
                  ? 'Drop the image here...'
                  : 'Drag & drop your brand image here, or click to select'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Validation Summary */}
      <div className="bg-gray-50 rounded-lg p-4 space-y-2">
        <h4 className="font-medium text-gray-900 text-sm">Registration Requirements:</h4>
        <div className="space-y-1 text-sm">
          <div className={`flex items-center space-x-2 ${email ? 'text-green-600' : 'text-gray-500'}`}>
            <span className={email ? 'text-green-500' : 'text-gray-400'}>✓</span>
            <span>Valid email address</span>
          </div>
          <div className={`flex items-center space-x-2 ${username ? 'text-green-600' : 'text-gray-500'}`}>
            <span className={username ? 'text-green-500' : 'text-gray-400'}>✓</span>
            <span>Username provided</span>
          </div>
          <div className={`flex items-center space-x-2 ${password.length >= 6 ? 'text-green-600' : 'text-gray-500'}`}>
            <span className={password.length >= 6 ? 'text-green-500' : 'text-gray-400'}>✓</span>
            <span>Password (min 6 characters)</span>
          </div>
          <div className={`flex items-center space-x-2 ${password === confirmPassword && confirmPassword ? 'text-green-600' : 'text-gray-500'}`}>
            <span className={password === confirmPassword && confirmPassword ? 'text-green-500' : 'text-gray-400'}>✓</span>
            <span>Passwords match</span>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading || !email || !username || password.length < 6 || password !== confirmPassword}
        className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Creating account...' : 'Create Account'}
      </button>
    </form>
  )
}
