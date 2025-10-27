'use client'

import { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Upload, Sparkles, Download, Copy, Check } from 'lucide-react'

interface GeneratedContent {
  title: string
  caption: string
  hashtags: string[]
  post_type: string
  visual_style: string
  tone: string
}

export default function ContentTab() {
  const [instructions, setInstructions] = useState('')
  const [uploadedImages, setUploadedImages] = useState<File[]>([])
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent[]>([])
  const [loading, setLoading] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp']
    },
    multiple: true,
    onDrop: (acceptedFiles) => {
      setUploadedImages(prev => [...prev, ...acceptedFiles])
    }
  })

  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index))
  }

  const generateContent = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!instructions.trim()) {
      toast.error('Please provide instructions for content generation')
      return
    }

    if (uploadedImages.length === 0) {
      toast.error('Please upload at least one image')
      return
    }

    setLoading(true)

    try {
      const token = localStorage.getItem('access_token')
      const formData = new FormData()
      formData.append('instructions', instructions)
      
      uploadedImages.forEach((image, index) => {
        formData.append('images', image)
      })

      const response = await axios.post('http://localhost:8000/content/generate', formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      })

      setGeneratedContent(response.data.content.final_posts || [])
      toast.success('Content generated successfully!')
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to generate content')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(null), 2000)
      toast.success('Copied to clipboard!')
    } catch (error) {
      toast.error('Failed to copy to clipboard')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Content Generation</h3>
        <p className="text-gray-600">
          Upload images and provide instructions to generate branded content for your restaurant.
        </p>
      </div>

      <form onSubmit={generateContent} className="space-y-6">
        {/* Instructions */}
        <div>
          <label htmlFor="instructions" className="block text-sm font-medium text-gray-700 mb-2">
            Content Instructions
          </label>
          <textarea
            id="instructions"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Describe what kind of content you want to create... For example: 'Create posts for our new summer menu featuring fresh salads and grilled items. Focus on healthy, vibrant presentation.'"
            className="input-field min-h-[100px] resize-none"
            required
          />
        </div>

        {/* Image Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Upload Images
          </label>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              {isDragActive
                ? 'Drop the images here...'
                : 'Drag & drop images here, or click to select'}
            </p>
          </div>

          {/* Uploaded Images Preview */}
          {uploadedImages.length > 0 && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {uploadedImages.map((image, index) => (
                <div key={index} className="relative group">
                  <img
                    src={URL.createObjectURL(image)}
                    alt={`Upload ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <button
                    onClick={() => removeImage(index)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !instructions.trim() || uploadedImages.length === 0}
          className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Generating Content...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              Generate Content
            </>
          )}
        </button>
      </form>

      {/* Generated Content */}
      {generatedContent.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-gray-900">Generated Content</h4>
          {generatedContent.map((content, index) => (
            <div key={index} className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="font-medium text-gray-900">{content.title}</h5>
                <div className="flex space-x-2">
                  <button
                    onClick={() => copyToClipboard(content.caption, index)}
                    className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-900"
                  >
                    {copiedIndex === index ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              
              <div className="bg-white rounded-lg p-3">
                <p className="text-gray-800 mb-2">{content.caption}</p>
                {content.hashtags && content.hashtags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {content.hashtags.map((hashtag, tagIndex) => (
                      <span
                        key={tagIndex}
                        className="bg-primary-100 text-primary-800 text-xs px-2 py-1 rounded"
                      >
                        {hashtag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="text-sm text-gray-600">
                <span className="font-medium">Style:</span> {content.visual_style} | 
                <span className="font-medium ml-2">Tone:</span> {content.tone}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
