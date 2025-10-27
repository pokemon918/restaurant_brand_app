'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useDropzone } from 'react-dropzone'
import { createClient } from '@supabase/supabase-js'
import axios from 'axios'
import toast from 'react-hot-toast'
import { 
  User, 
  Mail, 
  Camera, 
  LogOut, 
  Save, 
  Edit3, 
  X, 
  Check,
  Image as ImageIcon,
  Calendar,
  Shield
} from 'lucide-react'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

export default function ProfileTab() {
  const { user, signOut } = useAuth()
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [brandData, setBrandData] = useState<any>(null)
  
  // Form states
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [brandPrompt, setBrandPrompt] = useState('')
  
  // Image states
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

  useEffect(() => {
    if (user) {
      setUsername(user.username || '')
      setEmail(user.email || '')
      fetchBrandData()
    }
  }, [user])

  const fetchBrandData = async () => {
    try {
      const token = localStorage.getItem('access_token')
      const response = await axios.get('http://localhost:8000/brand', {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (response.data.brand) {
        setBrandData(response.data.brand)
        setBrandPrompt(response.data.brand.brand_prompt || '')
      }
    } catch (error) {
      console.error('Error fetching brand data:', error)
    }
  }

  const uploadBrandImage = async (imageFile: File) => {
    try {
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
    }
  }

  const handleSave = async () => {
    setSaving(true)
    
    try {
      let brandImageUrl = user?.brand_image_url

      // Upload new brand image if provided
      if (newBrandImage) {
        try {
          brandImageUrl = await uploadBrandImage(newBrandImage)
          toast.success('Brand image updated successfully!')
        } catch (error) {
          toast.error('Failed to upload brand image')
          return
        }
      }

      // Update user metadata
      if (brandImageUrl && brandImageUrl !== user?.brand_image_url) {
        const { error: updateError } = await supabase.auth.updateUser({
          data: { 
            username,
            brand_image_url: brandImageUrl 
          }
        })
        
        if (updateError) {
          console.error('Failed to update user metadata:', updateError)
          toast.error('Failed to update profile')
          return
        }
      } else if (username !== user?.username) {
        const { error: updateError } = await supabase.auth.updateUser({
          data: { username }
        })
        
        if (updateError) {
          console.error('Failed to update username:', updateError)
          toast.error('Failed to update username')
          return
        }
      }

      // Update brand prompt
      if (brandPrompt !== brandData?.brand_prompt) {
        const token = localStorage.getItem('access_token')
        const formData = new FormData()
        formData.append('brand_prompt', brandPrompt)

        await axios.post('http://localhost:8000/brand/create', formData, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }

      toast.success('Profile updated successfully!')
      setEditing(false)
      setNewBrandImage(null)
      setPreviewImage(null)
      
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditing(false)
    setUsername(user?.username || '')
    setEmail(user?.email || '')
    setBrandPrompt(brandData?.brand_prompt || '')
    setNewBrandImage(null)
    setPreviewImage(null)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Profile & Settings</h3>
        <p className="text-gray-600">
          Manage your account details, brand information, and preferences.
        </p>
      </div>

      {/* Account Information */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-lg font-semibold text-gray-900 flex items-center">
            <User className="h-5 w-5 mr-2" />
            Account
          </h4>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center space-x-1 px-3 py-2 text-sm text-primary-600 hover:text-primary-700"
            >
              <Edit3 className="h-4 w-4" />
              <span>Edit</span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          {/* Username */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <User className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-900">Username</p>
                {editing ? (
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="text-sm text-gray-600 bg-transparent border-none outline-none"
                    placeholder="Enter username"
                  />
                ) : (
                  <p className="text-sm text-gray-600">{user?.username || 'Not set'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Email */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <Mail className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-900">Email</p>
                <p className="text-sm text-gray-600">{user?.email}</p>
                <p className="text-xs text-gray-500">Cannot be changed</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Brand Information */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-lg font-semibold text-gray-900 flex items-center">
            <ImageIcon className="h-5 w-5 mr-2" />
            Brand
          </h4>
          <button
            onClick={() => window.location.href = '/edit-brand'}
            className="flex items-center space-x-1 px-3 py-2 text-sm text-primary-600 hover:text-primary-700"
          >
            <Edit3 className="h-4 w-4" />
            <span>Edit Brand</span>
          </button>
        </div>

        {/* Current Brand Image */}
        {user?.brand_image_url && !previewImage && (
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <img
                src={user.brand_image_url}
                alt="Brand"
                className="w-16 h-16 object-cover rounded-lg"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Brand Image</p>
                <p className="text-xs text-gray-600">Used for content generation</p>
              </div>
            </div>
          </div>
        )}

        {/* New Brand Image Preview */}
        {previewImage && (
          <div className="p-3 bg-green-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <img
                src={previewImage}
                alt="New Brand Preview"
                className="w-16 h-16 object-cover rounded-lg"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">New Brand Image</p>
                <p className="text-xs text-gray-600">Will replace current image</p>
              </div>
              <button
                onClick={() => {
                  setNewBrandImage(null)
                  setPreviewImage(null)
                }}
                className="text-red-500 hover:text-red-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Brand Image Upload */}
        {editing && (
          <div className="p-3 bg-gray-50 rounded-lg">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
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
                  <span className="text-sm text-green-600 font-medium">{newBrandImage.name}</span>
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
                  <Camera className="h-6 w-6 text-gray-400" />
                  <p className="text-sm text-gray-600">
                    {isDragActive ? 'Drop here...' : 'Tap to upload image'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Security & Actions */}
      <div className="space-y-4">
        <h4 className="text-lg font-semibold text-gray-900 flex items-center">
          <Shield className="h-5 w-5 mr-2" />
          Security
        </h4>
        
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <LogOut className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-900">Sign Out</p>
                <p className="text-xs text-gray-600">Sign out of your account</p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="px-3 py-1 text-sm text-red-600 hover:text-red-700"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Edit Actions */}
      {editing && (
        <div className="flex items-center justify-end space-x-3 pt-4">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
