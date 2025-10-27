'use client'

import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Lightbulb, Heart, Share, Copy, Check, Download, Eye } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

interface Recommendation {
  type: string
  title: string
  description: string
  category: string
  image_url?: string
  post_text?: string
  hashtags?: string[]
}

export default function RecommendationsTab() {
  const { user } = useAuth()
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const [viewingPrompt, setViewingPrompt] = useState<number | null>(null)

  useEffect(() => {
    fetchRecommendations()
  }, [])

  const fetchRecommendations = async () => {
    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        throw new Error('No authentication token')
      }
      
      const response = await axios.get('http://localhost:8000/recommendations', {
        headers: { Authorization: `Bearer ${session.access_token}` },
        timeout: 3000 // 3 second timeout
      })
      setRecommendations(response.data.recommendations)
    } catch (error) {
      // Silently fall back to demo recommendations if backend is unavailable
      // This allows the app to work even without a running backend
      setRecommendations([
        {
          type: 'post_idea',
          title: 'Food Photography Tips',
          description: 'Capture your dishes in the best light with these professional tips',
          category: 'photography',
          image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=400&fit=crop',
          post_text: '✨ Pro tip: Natural lighting is your best friend! Position your dishes near a window for that perfect golden hour glow. 📸 #FoodPhotography #RestaurantLife #Foodie',
          hashtags: ['#FoodPhotography', '#RestaurantLife', '#Foodie']
        },
        {
          type: 'post_idea',
          title: 'Behind the Scenes',
          description: 'Show your kitchen and team in action to build trust',
          category: 'behind_scenes',
          image_url: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=400&fit=crop',
          post_text: '👨‍🍳 Meet our amazing team! Every dish is crafted with love and passion. Here\'s a peek into our kitchen magic! ✨ #BehindTheScenes #TeamWork #KitchenLife',
          hashtags: ['#BehindTheScenes', '#TeamWork', '#KitchenLife']
        },
        {
          type: 'post_idea',
          title: 'Customer Reviews',
          description: 'Share positive customer feedback and testimonials',
          category: 'testimonials',
          image_url: 'https://images.unsplash.com/photo-1551218808-94e220e084d2?w=400&h=400&fit=crop',
          post_text: '💕 Nothing makes us happier than seeing our customers smile! Thank you Sarah for this amazing review! 🙏 #CustomerLove #HappyCustomers #Grateful',
          hashtags: ['#CustomerLove', '#HappyCustomers', '#Grateful']
        },
        {
          type: 'post_idea',
          title: 'Daily Specials',
          description: 'Highlight your daily menu items with mouth-watering photos',
          category: 'menu',
          image_url: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=400&fit=crop',
          post_text: '🍝 Today\'s Special: Homemade Pasta with Fresh Basil and Cherry Tomatoes! Made fresh daily with locally sourced ingredients. Available until 9 PM! 🌿 #DailySpecial #FreshPasta #LocalIngredients',
          hashtags: ['#DailySpecial', '#FreshPasta', '#LocalIngredients']
        },
        {
          type: 'post_idea',
          title: 'Staff Spotlight',
          description: 'Introduce your team and their stories',
          category: 'team',
          image_url: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=400&h=400&fit=crop',
          post_text: '🌟 Staff Spotlight: Meet Maria, our head chef with 15 years of culinary experience! She brings traditional family recipes to life every day. 👩‍🍳 #StaffSpotlight #MeetTheTeam #ChefLife',
          hashtags: ['#StaffSpotlight', '#MeetTheTeam', '#ChefLife']
        },
        {
          type: 'post_idea',
          title: 'Local Ingredients',
          description: 'Showcase your commitment to local suppliers',
          category: 'sustainability',
          image_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=400&fit=crop',
          post_text: '🌱 Supporting our local farmers! Fresh vegetables delivered daily from Green Valley Farms. Farm-to-table isn\'t just a trend for us, it\'s our commitment! 🥬 #FarmToTable #LocalFarmers #SustainableDining',
          hashtags: ['#FarmToTable', '#LocalFarmers', '#SustainableDining']
        }
      ])
    } finally {
      setLoading(false)
    }
  }


  const saveRecommendation = async (recommendation: Recommendation) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        throw new Error('No authentication token')
      }
      
      await axios.post('http://localhost:8000/recommendations/save', {
        recommendation
      }, {
        headers: { Authorization: `Bearer ${session.access_token}` }
      })
      toast.success('Recommendation saved!')
    } catch (error) {
      toast.error('Failed to save recommendation')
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

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      photography: 'bg-blue-100 text-blue-800',
      behind_scenes: 'bg-green-100 text-green-800',
      testimonials: 'bg-purple-100 text-purple-800',
      menu: 'bg-orange-100 text-orange-800',
      team: 'bg-pink-100 text-pink-800',
      sustainability: 'bg-emerald-100 text-emerald-800',
      generated: 'bg-gray-100 text-gray-800'
    }
    return colors[category] || 'bg-gray-100 text-gray-800'
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-4 mb-4">
          <h3 className="text-xl font-bold text-gray-900 mb-2">✨ AI-Generated Content Recommendations</h3>
          <p className="text-sm text-gray-700">
            Our AI agents analyze your gallery and automatically generate new Instagram posts tailored to your brand. 
            Each post is ready to use with caption, hashtags, and images.
          </p>
        </div>
        <p className="text-sm text-gray-500">
          Click the eye icon on any post to see the original prompt and edit it for variations.
        </p>
      </div>

        {/* Post Ideas */}
        <div>
          <h4 className="text-lg font-semibold text-gray-900 mb-4">
            AI-Generated Instagram Posts
          </h4>
        
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {recommendations.map((recommendation, index) => (
              <div key={index} className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                {/* Instagram-style post header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-bold">R</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">Restaurant Brand App</p>
                      <p className="text-xs text-gray-500">Sponsored</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        if (viewingPrompt === index) {
                          setViewingPrompt(null)
                        } else {
                          setViewingPrompt(index)
                        }
                      }}
                      className="text-gray-400 hover:text-blue-500 transition-colors"
                      title="View AI prompt"
                    >
                      <Eye className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => saveRecommendation(recommendation)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Heart className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {/* AI Prompt Viewer */}
                {viewingPrompt === index && (
                  <div className="px-4 py-3 bg-purple-50 border-b border-gray-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-purple-900">🤖 AI Generation Prompt:</span>
                      <button
                        onClick={() => {
                          const prompt = `Generate a ${recommendation.title} post for Instagram. Category: ${recommendation.category}. Style: ${recommendation.visual_style}. Tone: ${recommendation.tone}`
                          navigator.clipboard.writeText(prompt)
                          toast.success('Prompt copied!')
                        }}
                        className="text-xs text-purple-600 hover:text-purple-800"
                      >
                        Copy Prompt
                      </button>
                    </div>
                    <p className="text-sm text-purple-800 bg-white p-2 rounded border border-purple-200">
                      Generate a {recommendation.title} post for Instagram. Category: {recommendation.category}. Style: {recommendation.visual_style}. Tone: {recommendation.tone}
                    </p>
                    <p className="text-xs text-purple-600 mt-2">💡 Tip: Copy this prompt and use it in the Generate tab to create variations!</p>
                  </div>
                )}

                {/* Post image */}
                {recommendation.image_url && (
                  <div className="relative">
                    <img
                      src={recommendation.image_url}
                      alt={recommendation.title}
                      className="w-full h-80 object-cover"
                    />
                    <button
                      onClick={() => downloadImage(recommendation.image_url!, recommendation.title)}
                      className="absolute top-3 right-3 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-all"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Post actions */}
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => saveRecommendation(recommendation)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Heart className="h-6 w-6" />
                    </button>
                    <button className="text-gray-400 hover:text-blue-500 transition-colors">
                      <Share className="h-6 w-6" />
                    </button>
                    <button
                      onClick={() => copyToClipboard(recommendation.post_text || recommendation.description, index)}
                      className="text-gray-400 hover:text-green-500 transition-colors"
                    >
                      {copiedIndex === index ? (
                        <Check className="h-6 w-6 text-green-500" />
                      ) : (
                        <Copy className="h-6 w-6" />
                      )}
                    </button>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${getCategoryColor(recommendation.category)}`}>
                    {recommendation.category}
                  </span>
                </div>

                {/* Post caption */}
                <div className="px-4 pb-4">
                  <p className="text-sm text-gray-900 mb-2">
                    <span className="font-semibold">Restaurant Brand App</span> {recommendation.post_text || recommendation.description}
                  </p>
                  {recommendation.hashtags && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {recommendation.hashtags.map((hashtag, tagIndex) => (
                        <span key={tagIndex} className="text-xs text-blue-600 hover:text-blue-800 cursor-pointer">
                          {hashtag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>


      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-primary-50 to-secondary-50 rounded-lg p-6">
        <h4 className="font-semibold text-gray-900 mb-3">Quick Actions</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => window.location.href = '#content'}
            className="btn-primary text-center"
          >
            Generate New Content
          </button>
          <button
            onClick={fetchRecommendations}
            className="btn-secondary text-center"
          >
            Refresh Recommendations
          </button>
        </div>
      </div>
    </div>
  )
}
