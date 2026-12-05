'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Bot, Settings, Zap, MessageSquarePlus, History, Download } from 'lucide-react'
import ModelSelector, { getModelCapabilities } from '@/components/ModelSelector'
import ChatMessage from '@/components/ChatMessage'
import SettingsModal from '@/components/Settings'
import Notification from '@/components/Notification'
import FileUpload from '@/components/FileUpload'
import SearchToggle from '@/components/SearchToggle'
import ChatHistory from '@/components/ChatHistory'
import { sendMessage, sendMessageStream, type UsageData } from '@/lib/openrouter'
import { searchWithExa, formatSearchResults, shouldPerformSearch } from '@/lib/search'
import { useTheme } from '@/contexts/ThemeContext'
import { retroSounds } from '@/lib/sounds'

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

const SUGGESTIONS = [
  'Explain quantum computing simply',
  'Write a Python sorting algorithm',
  'Help me draft a professional email',
  'What are the latest AI trends?',
]

const ASCII_WELCOME = `
 ██████╗  ██████╗  ██████╗
██╔════╝ ██╔═████╗██╔═████╗
██████╗  ██║██╔██║██║██╔██║
██╔═══╝  ████╔╝██║████╔╝██║
███████╗ ╚██████╔╝╚██████╔╝
╚══════╝  ╚═════╝  ╚═════╝
 MODEL 8 — FREE AI TERMINAL
`

export default function Home() {
  const { theme } = useTheme()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedModel, setSelectedModel] = useState('mistralai/mistral-7b-instruct:free')
  const [showSettings, setShowSettings] = useState(false)
  const [notification, setNotification] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [searchEnabled, setSearchEnabled] = useState(true)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [systemPrompt, setSystemPrompt] = useState('')
  const [lastUsage, setLastUsage] = useState<UsageData | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const activeConversationIdRef = useRef<string | null>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId
  }, [activeConversationId])

  useEffect(() => {
    const saved = localStorage.getItem('200model8-conversations')
    if (saved) {
      try {
        const parsed: Conversation[] = JSON.parse(saved)
        const withDates = parsed.map(conv => ({
          ...conv,
          messages: conv.messages.map(msg => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }))
        }))
        setConversations(withDates)
      } catch {}
    }
  }, [])

  useEffect(() => {
    if (conversations.length > 0) {
      localStorage.setItem('200model8-conversations', JSON.stringify(conversations))
    }
  }, [conversations])

  useEffect(() => {
    if (messages.length === 0) return

    const title = messages.find(m => m.role === 'user')?.content.slice(0, 40) || 'New Chat'
    const currentId = activeConversationIdRef.current

    if (currentId) {
      setConversations(prev => prev.map(c =>
        c.id === currentId
          ? { ...c, messages, title, updatedAt: Date.now() }
          : c
      ))
    } else {
      const newId = Date.now().toString()
      activeConversationIdRef.current = newId
      setActiveConversationId(newId)
      setConversations(prev => [{
        id: newId,
        title,
        messages,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }, ...prev])
    }
  }, [messages])

  useEffect(() => {
    const saved = localStorage.getItem('200model8-system-prompt')
    if (saved) setSystemPrompt(saved)
  }, [])

  useEffect(() => {
    retroSounds.isEnabled()
  }, [])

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
    setActiveConversationId(null)
    setNotification('Started new chat')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleSelectConversation = (id: string) => {
    const conversation = conversations.find(c => c.id === id)
    if (conversation) {
      setMessages(conversation.messages)
      setActiveConversationId(id)
      setShowHistory(false)
    }
  }

  const handleDeleteConversation = (id: string) => {
    const updated = conversations.filter(c => c.id !== id)
    setConversations(updated)
    if (activeConversationIdRef.current === id) {
      setMessages([])
      setActiveConversationId(null)
    }
    localStorage.setItem('200model8-conversations', JSON.stringify(updated))
  }

  const handleExportChat = () => {
    if (messages.length === 0) return

    const modelNames: { [key: string]: string } = {
      'mistralai/mistral-7b-instruct:free': 'Mistral 7B',
      'deepseek/deepseek-chat': 'DeepSeek Chat',
      'deepseek/deepseek-chat-v3-0324:free': 'DeepSeek V3',
      'anthropic/claude-3-haiku:beta': 'Claude 3 Haiku Beta',
      'meta-llama/llama-3.2-11b-vision-instruct:free': 'Llama 3.2 11B Vision',
      'featherless/qwerky-72b:free': 'Qwerky 72B',
      'anthropic/claude-3-haiku': 'Claude 3 Haiku',
      'openai/gpt-3.5-turbo': 'GPT-3.5 Turbo'
    }

    const modelName = modelNames[selectedModel] || selectedModel
    const date = new Date().toLocaleDateString()

    let markdown = `# 200Model8 Chat Export\n`
    markdown += `**Model:** ${modelName}\n`
    markdown += `**Date:** ${date}\n\n---\n\n`

    messages.forEach(msg => {
      const role = msg.role === 'user' ? '**You**' : '**Assistant**'
      markdown += `### ${role}\n\n${msg.content}\n\n---\n\n`
    })

    markdown += `\n*Exported from [200Model8](https://200-model8-chat.vercel.app)*\n`

    const blob = new Blob([markdown], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `200model8-chat-${Date.now()}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    setNotification('Chat exported!')
  }

  const handleEditMessage = async (messageId: string, newContent: string) => {
    const messageIndex = messages.findIndex(msg => msg.id === messageId)
    if (messageIndex === -1) return

    const updatedMessages = [...messages]
    updatedMessages[messageIndex] = { ...updatedMessages[messageIndex], content: newContent }

    const messagesToKeep = updatedMessages.slice(0, messageIndex + 1)
    setMessages(messagesToKeep)
    setIsLoading(true)

    const assistantId = (Date.now() + 1).toString()
    const placeholderMessage: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date()
    }
    setMessages(prev => [...prev, placeholderMessage])

    try {
      try {
        await sendMessageStream(
          newContent,
          selectedModel,
          messagesToKeep.slice(0, -1),
          undefined,
          systemPrompt || undefined,
          (streamedContent) => {
            setMessages(prev => prev.map(msg =>
              msg.id === assistantId ? { ...msg, content: streamedContent } : msg
            ))
          },
          (usage) => setLastUsage(usage)
        )
      } catch (streamError) {
        console.warn('Streaming failed, falling back:', streamError)
        const response = await sendMessage(
          newContent, selectedModel, messagesToKeep.slice(0, -1), undefined, systemPrompt || undefined
        )
        setMessages(prev => prev.map(msg =>
          msg.id === assistantId ? { ...msg, content: response } : msg
        ))
      }
    } catch (error) {
      console.error('Error sending edited message:', error)
      setMessages(prev => prev.map(msg =>
        msg.id === assistantId
          ? { ...msg, content: 'Sorry, I encountered an error. Please try again.' }
          : msg
      ))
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
    if (theme === 'retro' || theme === 'amber') {
      retroSounds.playSendBeep()
    }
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

      const assistantId = (Date.now() + 1).toString()
      const assistantMessage: Message = {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, assistantMessage])

      try {
        await sendMessageStream(
          searchResults ? `${searchResults}\n\nUser question: ${content.trim()}` : content.trim(),
          selectedModel,
          messages,
          file || undefined,
          systemPrompt || undefined,
          (streamedContent) => {
            setMessages(prev => prev.map(msg =>
              msg.id === assistantId ? { ...msg, content: streamedContent } : msg
            ))
          },
          (usage) => setLastUsage(usage)
        )
        if (theme === 'retro' || theme === 'amber') {
          retroSounds.playReceiveBlip()
        }
      } catch (streamError) {
        console.warn('Streaming failed, falling back to standard request:', streamError)
        const response = await sendMessage(
          searchResults ? `${searchResults}\n\nUser question: ${content.trim()}` : content.trim(),
          selectedModel,
          messages,
          file || undefined,
          systemPrompt || undefined
        )
        setMessages(prev => prev.map(msg =>
          msg.id === assistantId ? { ...msg, content: response } : msg
        ))
        if (theme === 'retro' || theme === 'amber') {
          retroSounds.playReceiveBlip()
        }
      }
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault()
        handleNewChat()
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'S') {
        e.preventDefault()
        setShowHistory(prev => !prev)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault()
        setShowSettings(prev => !prev)
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'E') {
        e.preventDefault()
        handleExportChat()
      }
      if (e.key === 'Escape') {
        if (showSettings) setShowSettings(false)
        if (showHistory) setShowHistory(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showSettings, showHistory, messages])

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
            onClick={() => setShowHistory(!showHistory)}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
            title="Chat History"
          >
            <History className="w-4 h-4 text-white" />
          </button>
          {messages.length > 0 && (
            <button
              onClick={handleExportChat}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              title="Export Chat"
            >
              <Download className="w-4 h-4 text-white" />
            </button>
          )}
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
            {(theme === 'retro' || theme === 'amber') ? (
              <>
                <pre
                  className="text-xs sm:text-sm font-mono mb-6 leading-tight text-center whitespace-pre"
                  style={{ color: theme === 'amber' ? '#ffaa00' : '#33ff33' }}
                >
                  {ASCII_WELCOME}
                </pre>
                <p className="text-sm mb-6 font-mono" style={{ color: theme === 'amber' ? '#996600' : '#1a9a1a' }}>
                  {'>'} READY. TYPE YOUR QUERY BELOW...
                </p>
                <div className="w-full max-w-xl space-y-2">
                  {SUGGESTIONS.map((suggestion, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-4 py-2 rounded font-mono text-sm transition-all"
                      style={{
                        color: theme === 'amber' ? '#cc8800' : '#22cc22',
                        backgroundColor: 'transparent',
                        border: `1px solid ${theme === 'amber' ? 'rgba(255,170,0,0.2)' : 'rgba(0,255,0,0.2)'}`
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = theme === 'amber' ? 'rgba(255,170,0,0.1)' : 'rgba(0,255,0,0.1)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent'
                      }}
                    >
                      {'>'} {suggestion}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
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
              </>
            )}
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
            {isLoading && (messages.length === 0 || messages[messages.length - 1]?.content === '') && (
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

      {/* Token counter */}
      {lastUsage && messages.length > 0 && (
        <div className="text-center py-1">
          <span className="text-[10px] text-gray-500">
            Last response: {lastUsage.completion_tokens} tokens · Total: {lastUsage.total_tokens} tokens
          </span>
        </div>
      )}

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
              if (theme === 'retro' || theme === 'amber') {
                retroSounds.playKeyClick()
              }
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
        <div className="flex items-center justify-center gap-4 mt-2">
          <p className="text-[11px] text-gray-500">200Model8 may produce inaccurate information</p>
          <span className="text-[11px] text-gray-500 hidden sm:inline">
            Ctrl+N new · Ctrl+, settings
          </span>
        </div>
      </form>

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        systemPrompt={systemPrompt}
        onSystemPromptChange={setSystemPrompt}
      />

      <ChatHistory
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onNewChat={handleNewChat}
      />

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
