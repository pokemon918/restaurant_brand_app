'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import ContentTab from './ContentTab'
import RecommendationsTab from './RecommendationsTab'
import ProfileTab from './ProfileTab'
import GalleryTab from './GalleryTab'
import { Sparkles, Lightbulb, User, Image as ImageIcon } from 'lucide-react'

export default function Dashboard() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('content')

  const tabs = [
    {
      id: 'content',
      name: 'Generate',
      icon: Sparkles,
      description: 'Create new posts using AI'
    },
    {
      id: 'gallery',
      name: 'Gallery',
      icon: ImageIcon,
      description: 'Your generated content'
    },
    {
      id: 'recommendations',
      name: 'Ideas',
      icon: Lightbulb,
      description: 'Get inspired with post ideas'
    },
    {
      id: 'profile',
      name: 'Profile',
      icon: User,
      description: 'Account settings'
    }
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back, {user?.username || user?.email}!
        </h2>
        <p className="text-gray-600">
          Manage your restaurant's brand and create engaging content
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="mb-8">
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-md font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="hidden sm:block">{tab.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="card">
        {activeTab === 'content' && <ContentTab />}
        {activeTab === 'gallery' && <GalleryTab />}
        {activeTab === 'recommendations' && <RecommendationsTab />}
        {activeTab === 'profile' && <ProfileTab />}
      </div>
    </div>
  )
}
