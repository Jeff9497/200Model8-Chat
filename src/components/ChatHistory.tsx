'use client'

import { History, Plus, Trash2, X, MessageSquare } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: number
  updatedAt: number
}

interface ChatHistoryProps {
  isOpen: boolean
  onClose: () => void
  conversations: Conversation[]
  activeConversationId: string | null
  onSelectConversation: (id: string) => void
  onDeleteConversation: (id: string) => void
  onNewChat: () => void
}

function getRelativeTime(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days === 1) return 'Yesterday'

  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function ChatHistory({
  isOpen,
  onClose,
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  onNewChat,
}: ChatHistoryProps) {
  if (!isOpen) return null

  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 sm:hidden"
        onClick={onClose}
      />

      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-full sm:w-72 bg-gray-900/95 backdrop-blur-lg border-r border-white/10 z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-medium text-white">Chat History</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        {/* New Chat button */}
        <div className="p-3 border-b border-white/10">
          <button
            onClick={() => { onNewChat(); onClose() }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-sm text-white"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Conversations list */}
        <div className="flex-1 overflow-y-auto scrollbar-thin py-2">
          {sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 gap-2 text-gray-500">
              <MessageSquare className="w-6 h-6" />
              <p className="text-sm">No conversations yet</p>
            </div>
          ) : (
            sorted.map(conv => (
              <div
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`group relative flex items-start justify-between px-3 py-2.5 mx-2 rounded-lg cursor-pointer transition-colors ${
                  conv.id === activeConversationId
                    ? 'bg-white/10'
                    : 'hover:bg-white/5'
                }`}
              >
                <div className="flex-1 min-w-0 pr-6">
                  <p className="text-sm text-white truncate">
                    {conv.title.length > 40 ? conv.title.slice(0, 40) + '...' : conv.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {getRelativeTime(conv.updatedAt)}
                  </p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteConversation(conv.id) }}
                  className="absolute right-2 top-2.5 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-white/10 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5 text-gray-400" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  )
}
