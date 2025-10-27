'use client'

import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { ImageIcon, Download, Copy, Check, Edit3, Eye } from 'lucide-react'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

interface GeneratedPost {
  id: string
  title: string
  caption: string
  hashtags: string[]
  image_url?: string
  post_type: string
  visual_style: string
  tone: string
  prompt_used?: string
  created_at: string
}

export default function GalleryTab() {
  const [posts, setPosts] = useState<GeneratedPost[]>([])
  const [loading, setLoading] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const [viewingPrompt, setViewingPrompt] = useState<string | null>(null)

  useEffect(() => {
    fetchGeneratedContent()
  }, [])

  const fetchGeneratedContent = async () => {
    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        throw new Error('No authentication token')
      }

      const response = await axios.get('http://localhost:8000/content/history', {
        headers: { Authorization: `Bearer ${session.access_token}` },
        timeout: 3000
      })

      // Parse the generated content from history
      const parsedPosts = response.data.content_history
        .filter((item: any) => item.generated_content)
        .map((item: any) => {
          try {
            const content = JSON.parse(item.generated_content)
            return {
              id: item.id,
              ...content,
              image_url: item.processed_images ? JSON.parse(item.processed_images)?.[0] : undefined,
              prompt_used: item.instructions,
              created_at: item.created_at
            }
          } catch (e) {
            return null
          }
        })
        .filter((post: any) => post !== null)

      setPosts(parsedPosts)
    } catch (error: any) {
      // Timeout or backend unavailable - silently show empty gallery
      // This is expected when backend is not running
      if (error.code !== 'ECONNABORTED') {
        console.error('Error fetching content:', error)
      }
      setPosts([])
    } finally {
      setLoading(false)
    }
  }

  const downloadImage = async (imageUrl: string, title: string) => {
    try {
      const response = await fetch(imageUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${title.replace(/\s+/g, '_')}.jpg`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      toast.success('Image downloaded!')
    } catch (error) {
      toast.error('Failed to download image')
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

  const copyPrompt = async (prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt)
      toast.success('Prompt copied to clipboard!')
    } catch (error) {
      toast.error('Failed to copy prompt')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="text-center py-12">
        <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Your Generated Content Library</h3>
        <p className="text-gray-600 mb-4 max-w-md mx-auto">
          All content you create using AI will be saved here. View the original prompt, download images, or copy captions for Instagram.
        </p>
        <p className="text-sm text-gray-500">
          Start by generating content in the "Generate" tab
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-gray-900 flex items-center">
            <ImageIcon className="h-6 w-6 mr-2 text-primary-500" />
            Your Gallery
          </h3>
          <p className="text-gray-600 mt-1">
            View and manage your generated content
          </p>
        </div>
      </div>

      {/* Instagram-style posts */}
      <div className="space-y-6">
        {posts.map((post, index) => (
          <div key={post.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
            {/* Post header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-bold">R</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Your Restaurant</p>
                  <p className="text-xs text-gray-500">
                    {new Date(post.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (viewingPrompt === post.id) {
                    setViewingPrompt(null)
                  } else {
                    setViewingPrompt(post.id)
                  }
                }}
                className="text-gray-400 hover:text-blue-500 transition-colors"
                title="View prompt"
              >
                <Eye className="h-5 w-5" />
              </button>
            </div>

            {/* Post image */}
            {post.image_url && (
              <div className="relative">
                <img
                  src={post.image_url}
                  alt={post.title}
                  className="w-full h-96 object-cover"
                />
                <button
                  onClick={() => downloadImage(post.image_url!, post.title)}
                  className="absolute top-3 right-3 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-all"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Prompt viewer */}
            {viewingPrompt === post.id && post.prompt_used && (
              <div className="px-4 py-3 bg-blue-50 border-b border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-blue-900">Original Prompt:</span>
                  <button
                    onClick={() => copyPrompt(post.prompt_used!)}
                    className="text-xs text-blue-600 hover:text-blue-800"
                  >
                    Copy Prompt
                  </button>
                </div>
                <p className="text-sm text-blue-800">{post.prompt_used}</p>
              </div>
            )}

            {/* Post actions */}
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center space-x-4">
                <button className="text-gray-400 hover:text-red-500 transition-colors">
                  ♥
                </button>
                <button className="text-gray-400 hover:text-blue-500 transition-colors">
                  ⟲
                </button>
                <button
                  onClick={() => copyToClipboard(post.caption + '\n\n' + (post.hashtags || []).join(' '), index)}
                  className="text-gray-400 hover:text-green-500 transition-colors"
                >
                  {copiedIndex === index ? (
                    <Check className="h-6 w-6 text-green-500" />
                  ) : (
                    <Copy className="h-6 w-6" />
                  )}
                </button>
              </div>
              <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-800">
                {post.visual_style}
              </span>
            </div>

            {/* Post caption */}
            <div className="px-4 pb-4">
              <p className="text-sm text-gray-900 mb-2">
                <span className="font-semibold">Your Restaurant</span> {post.caption}
              </p>
              {post.hashtags && post.hashtags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {post.hashtags.map((hashtag, tagIndex) => (
                    <span key={tagIndex} className="text-xs text-blue-600 hover:text-blue-800 cursor-pointer">
                      {hashtag}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-2 text-xs text-gray-500">
                Style: {post.visual_style} | Tone: {post.tone}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

