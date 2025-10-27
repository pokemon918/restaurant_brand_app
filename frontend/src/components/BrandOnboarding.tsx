'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useDropzone } from 'react-dropzone'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Save, Upload, Image as ImageIcon, X, Camera } from 'lucide-react'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

interface BrandOnboardingProps {
  onComplete: () => void
}

export default function BrandOnboarding({ onComplete }: BrandOnboardingProps) {
  const { user, refreshUser } = useAuth()
  const [brandPrompt, setBrandPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [newBrandImage, setNewBrandImage] = useState<File | null>(null)
  const [previewImage, setPreviewImage] = useState<string | null>(null)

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

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!brandPrompt.trim()) {
      toast.error('Please enter your brand description')
      return
    }
    
    setSaving(true)

    try {
      let brandImageUrl = user?.brand_image_url

      // Upload new brand image if provided
      if (newBrandImage) {
        try {
          brandImageUrl = await uploadBrandImage(newBrandImage)
          toast.success('Brand image uploaded successfully!')
        } catch (error) {
          toast.error('Failed to upload brand image, but brand description will be saved')
        }
      }

      // Update user metadata with new brand image URL
      if (brandImageUrl && brandImageUrl !== user?.brand_image_url) {
        const { error: updateError } = await supabase.auth.updateUser({
          data: { brand_image_url: brandImageUrl }
        })
        
        if (updateError) {
          console.error('Failed to update user metadata:', updateError)
        }
      }

      // Save brand prompt to backend
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        throw new Error('No authentication token found')
      }

      const formData = new FormData()
      formData.append('brand_prompt', brandPrompt)

      await axios.post('http://localhost:8000/brand/create', formData, {
        headers: { Authorization: `Bearer ${session.access_token}` }
      })

      toast.success('Brand created successfully!')
      
      // Refresh user data to get updated brand_image_url
      await refreshUser()
      
      // Clear the new image state
      setNewBrandImage(null)
      setPreviewImage(null)
      
      onComplete()
      
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to create brand')
    } finally {
      setSaving(false)
    }
  }


  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Welcome to Restaurant Brand App
          </h1>
          <p className="text-gray-600">
            Let's start by defining your restaurant's brand identity
          </p>
        </div>
        
        <div className="card">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Brand Definition
            </h2>
            <p className="text-gray-600">
              Define your restaurant's brand style and personality. This will be used to generate consistent content.
            </p>
          </div>

          {/* New Brand Image Preview */}
          {previewImage && (
            <div className="mb-6 bg-green-50 rounded-lg p-4">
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
          <form onSubmit={handleSaveBrand} className="space-y-4">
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
                onClick={() => window.history.back()}
                className="text-gray-600 hover:text-gray-800 text-sm font-medium flex items-center space-x-1"
              >
                <span>←</span>
                <span>Back</span>
              </button>
              
              <div className="flex items-center space-x-4">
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
                      Save Brand
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Brand Guidelines */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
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
  )
}