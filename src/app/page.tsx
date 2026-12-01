'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Bot, Settings, Zap, MessageSquarePlus } from 'lucide-react'
import ModelSelector, { getModelCapabilities } from '@/components/ModelSelector'
import ChatMessage from '@/components/ChatMessage'
import SettingsModal from '@/components/Settings'
import Notification from '@/components/Notification'
import FileUpload from '@/components/FileUpload'
import SearchToggle from '@/components/SearchToggle'
import { sendMessage } from '@/lib/openrouter'
import { searchWithExa, formatSearchResults, shouldPerformSearch } from '@/lib/search'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

const SUGGESTIONS = [
  'Explain quantum computing simply',
  'Write a Python sorting algorithm',
  'Help me draft a professional email',
  'What are the latest AI trends?',
]

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedModel, setSelectedModel] = useState('mistralai/mistral-7b-instruct:free')
  const [showSettings, setShowSettings] = useState(false)
  const [notification, setNotification] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [searchEnabled, setSearchEnabled] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px'
    }
  }

  const handleModelChange = (newModel: string) => {
    const modelNames: { [key: string]: string } = {
      'mistralai/mistral-7b-instruct:free': 'Mistral 7B (Free)',
      'deepseek/deepseek-chat': 'DeepSeek Chat (Free)',
      'deepseek/deepseek-chat-v3-0324:free': 'DeepSeek Chat V3 (Free)',
      'anthropic/claude-3-haiku:beta': 'Claude 3 Haiku Beta (Free)',
      'meta-llama/llama-3.2-11b-vision-instruct:free': 'Llama 3.2 11B Vision (Free)',
      'featherless/qwerky-72b:free': 'Qwerky 72B (Free)',
      'anthropic/claude-3-haiku': 'Claude 3 Haiku (Low Cost)',
      'openai/gpt-3.5-turbo': 'GPT-3.5 Turbo (Low Cost)'
    }
    setSelectedModel(newModel)
    const modelName = modelNames[newModel] || newModel.split('/')[1]?.replace('-', ' ') || newModel
    setNotification(`Switched to ${modelName}`)
  }

  const handleNewChat = () => {
    setMessages([])
    setInput('')
    setSelectedFile(null)
    setNotification('Started new chat')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleEditMessage = async (messageId: string, newContent: string) => {
    const messageIndex = messages.findIndex(msg => msg.id === messageId)
    if (messageIndex === -1) return

    const updatedMessages = [...messages]
    updatedMessages[messageIndex] = { ...updatedMessages[messageIndex], content: newContent }

    const messagesToKeep = updatedMessages.slice(0, messageIndex + 1)
    setMessages(messagesToKeep)

    setIsLoading(true)
    try {
      const response = await sendMessage(newContent, selectedModel, messagesToKeep.slice(0, -1))
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error sending edited message:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const submitContent = async (content: string, file: File | null) => {
    if ((!content.trim() && !file) || isLoading) return

    let messageContent = content.trim()
    if (file) {
      const fileInfo = file.type.startsWith('image/') ? `📷 ${file.name}` : `📄 ${file.name}`
      messageContent = messageContent ? `${fileInfo}\n${messageContent}` : fileInfo
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageContent,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setSelectedFile(null)
    setIsLoading(true)

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    try {
      let searchResults = ''

      if (searchEnabled && shouldPerformSearch(content.trim())) {
        try {
          const results = await searchWithExa(content.trim(), 5)
          if (results.length > 0) {
            searchResults = formatSearchResults(results)
            const searchMessage: Message = {
              id: (Date.now() + 0.5).toString(),
              role: 'assistant',
              content: `🔍 **Found relevant information:**\n\n${searchResults}\n\nLet me analyze this information for you...`,
              timestamp: new Date()
            }
            setMessages(prev => [...prev, searchMessage])
          }
        } catch (searchError) {
          console.error('Search failed:', searchError)
        }
      }

      const response = await sendMessage(
        searchResults ? `${searchResults}\n\nUser question: ${content.trim()}` : content.trim(),
        selectedModel,
        messages,
        file || undefined
      )

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date()
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again or check your API key configuration.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if ((!input.trim() && !selectedFile) || isLoading) return
    await submitContent(input, selectedFile)
  }

  const handleSuggestionClick = (suggestion: string) => {
    void submitContent(suggestion, null)
  }

  return (
    <div className="flex flex-col h-screen w-full bg-transparent">
      {/* Header */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-white/10 backdrop-blur-xl bg-black/20 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <h1 className="text-lg font-bold text-white">200Model8</h1>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleNewChat}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 transition-colors text-sm text-white"
            title="Start New Chat"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span className="hidden sm:inline">New</span>
          </button>
          <SearchToggle enabled={searchEnabled} onToggle={setSearchEnabled} />
          <ModelSelector selectedModel={selectedModel} onModelChange={handleModelChange} />
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto scrollbar-thin"
        style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
      >
        {messages.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center h-full px-4 py-8 min-h-[400px]">
            <div className="flex flex-col items-center gap-3 mb-8">
              <Zap className="w-12 h-12 text-yellow-400 animate-pulse" />
              <h2 className="text-3xl font-bold text-white">200Model8</h2>
              <p className="text-gray-400 text-sm">Free AI for Everyone</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl">
              {SUGGESTIONS.map((suggestion, i) => (
                <button
                  key={i}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="bg-white/10 hover:bg-white/20 border border-white/10 px-4 py-3 rounded-xl text-sm text-left text-gray-300 cursor-pointer transition-all hover:scale-[1.02]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                message={message}
                onEdit={message.role === 'user' ? handleEditMessage : undefined}
              />
            ))}
            {isLoading && (
              <div className="w-full px-4 py-6">
                <div className="max-w-3xl mx-auto flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex items-center gap-1 pt-2">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]"></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-white/10 bg-black/20 backdrop-blur-xl px-4 pt-4"
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
      >
        {selectedFile && (
          <div className="mb-2 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-lg text-sm text-gray-300 border border-white/10">
              <span>{selectedFile.name}</span>
            </div>
          </div>
        )}
        <div className="flex items-end gap-3 max-w-3xl mx-auto">
          <FileUpload
            onFileSelect={setSelectedFile}
            selectedFile={selectedFile}
            modelSupportsImages={getModelCapabilities(selectedModel).supportsImages}
          />
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              adjustTextareaHeight()
            }}
            placeholder="Message 200Model8..."
            rows={1}
            className="flex-1 bg-white/[0.07] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20 resize-none text-sm"
            style={{ minHeight: '44px', maxHeight: '200px' }}
            disabled={isLoading}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                if (!isLoading && (input.trim() || selectedFile)) {
                  void submitContent(input, selectedFile)
                }
              }
            }}
          />
          <button
            type="submit"
            disabled={isLoading || (!input.trim() && !selectedFile)}
            className="bg-violet-600 hover:bg-violet-500 disabled:bg-white/10 disabled:text-gray-600 rounded-xl p-3 transition-all text-white flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[11px] text-gray-500 mt-2 text-center">200Model8 may produce inaccurate information</p>
      </form>

      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />

      {notification && (
        <Notification
          message={notification}
          type="success"
          onClose={() => setNotification(null)}
        />
      )}
    </div>
  )
}
