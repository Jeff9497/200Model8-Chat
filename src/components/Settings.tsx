import { useState, useEffect } from 'react'
import { X, Key, Save, ExternalLink, Info, Palette, Terminal, Volume2 } from 'lucide-react'
import { setApiKey, getApiKey, removeApiKey } from '@/lib/openrouter'
import { useTheme } from '@/contexts/ThemeContext'
import { retroSounds } from '@/lib/sounds'

interface SettingsProps {
  isOpen: boolean
  onClose: () => void
  systemPrompt: string
  onSystemPromptChange: (prompt: string) => void
}

export default function Settings({ isOpen, onClose, systemPrompt, onSystemPromptChange }: SettingsProps) {
  const [apiKey, setApiKeyState] = useState('')
  const [saved, setSaved] = useState(false)
  const [localPrompt, setLocalPrompt] = useState('')
  const [soundsEnabled, setSoundsEnabled] = useState(false)
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    if (isOpen) {
      const existingKey = getApiKey()
      if (existingKey) {
        setApiKeyState(existingKey)
      }
      setLocalPrompt(systemPrompt)
      setSoundsEnabled(retroSounds.isEnabled())
    }
  }, [isOpen, systemPrompt])

  const handleSave = () => {
    if (apiKey.trim()) {
      setApiKey(apiKey.trim())
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  const handleRemove = () => {
    removeApiKey()
    setApiKeyState('')
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleSavePrompt = () => {
    onSystemPromptChange(localPrompt)
    localStorage.setItem('200model8-system-prompt', localPrompt)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleResetPrompt = () => {
    setLocalPrompt('')
    onSystemPromptChange('')
    localStorage.removeItem('200model8-system-prompt')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/20 w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/20 bg-gradient-to-r from-violet-500/10 to-purple-500/10 rounded-t-2xl">
          <h2 className="text-xl font-semibold text-white">Settings</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
          {/* API Key Section */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Key className="w-5 h-5 text-violet-400" />
              <label className="text-sm font-medium text-white">
                OpenRouter API Key
              </label>
            </div>

            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKeyState(e.target.value)}
              placeholder="sk-or-v1-..."
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            />

            <div className="flex space-x-2">
              <button
                onClick={handleSave}
                disabled={!apiKey.trim()}
                className="flex items-center space-x-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg text-white text-sm font-medium transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saved ? 'Saved!' : 'Save'}</span>
              </button>

              {getApiKey() && (
                <button
                  onClick={handleRemove}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white text-sm font-medium transition-colors"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* System Prompt Section */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Terminal className="w-5 h-5 text-green-400" />
              <label className="text-sm font-medium text-white">
                System Prompt
              </label>
            </div>
            <p className="text-xs text-gray-400">
              Customize the AI&apos;s personality and behavior. Leave empty for default.
            </p>
            <textarea
              value={localPrompt}
              onChange={(e) => setLocalPrompt(e.target.value)}
              placeholder="You are a helpful AI assistant..."
              rows={4}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent text-sm resize-none"
            />
            <div className="flex space-x-2">
              <button
                onClick={handleSavePrompt}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-white text-sm font-medium transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Save Prompt</span>
              </button>
              {localPrompt && (
                <button
                  onClick={handleResetPrompt}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg text-white text-sm font-medium transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Theme Section */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Palette className="w-5 h-5 text-purple-400" />
              <label className="text-sm font-medium text-white">
                Theme
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={() => setTheme('gradient')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  theme === 'gradient'
                    ? 'border-purple-500 bg-purple-500/20'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="w-full h-12 rounded bg-gradient-to-r from-blue-500 to-purple-600 mb-2"></div>
                <span className="text-sm text-white">Gradient</span>
              </button>

              <button
                onClick={() => setTheme('dark')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  theme === 'dark'
                    ? 'border-gray-500 bg-gray-500/20'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="w-full h-12 rounded bg-gray-800 mb-2"></div>
                <span className="text-sm text-white">Dark</span>
              </button>

              <button
                onClick={() => setTheme('light')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  theme === 'light'
                    ? 'border-blue-500 bg-blue-500/20'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="w-full h-12 rounded bg-white mb-2"></div>
                <span className="text-sm text-white">Light</span>
              </button>

              <button
                onClick={() => setTheme('retro')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  theme === 'retro'
                    ? 'border-green-500 bg-green-500/20'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="w-full h-12 rounded bg-black mb-2 flex items-center justify-center">
                  <span className="text-green-400 text-xs font-mono">&gt;_</span>
                </div>
                <span className="text-sm text-white">Retro</span>
              </button>

              <button
                onClick={() => setTheme('amber')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  theme === 'amber'
                    ? 'border-amber-500 bg-amber-500/20'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="w-full h-12 rounded bg-black mb-2 flex items-center justify-center">
                  <span className="text-amber-400 text-xs font-mono">█▓▒</span>
                </div>
                <span className="text-sm text-white">Amber</span>
              </button>

              <button
                onClick={() => setTheme('cyberpunk')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  theme === 'cyberpunk'
                    ? 'border-pink-500 bg-pink-500/20'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="w-full h-12 rounded bg-gradient-to-r from-purple-900 to-pink-900 mb-2 flex items-center justify-center">
                  <span className="text-pink-400 text-xs font-bold">ネオ</span>
                </div>
                <span className="text-sm text-white">Cyber</span>
              </button>

              <button
                onClick={() => setTheme('paper')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  theme === 'paper'
                    ? 'border-yellow-700 bg-yellow-700/20'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="w-full h-12 rounded bg-amber-50 mb-2 flex items-center justify-center">
                  <span className="text-gray-800 text-xs font-serif">Aa</span>
                </div>
                <span className="text-sm text-white">Paper</span>
              </button>
            </div>
          </div>

          {/* Sound Effects Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Volume2 className="w-5 h-5 text-blue-400" />
                <label className="text-sm font-medium text-white">
                  Retro Sound Effects
                </label>
              </div>
              <button
                onClick={() => {
                  const newState = !soundsEnabled
                  setSoundsEnabled(newState)
                  retroSounds.setEnabled(newState)
                  if (newState) retroSounds.playSendBeep()
                }}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  soundsEnabled ? 'bg-green-500' : 'bg-gray-600'
                }`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                  soundsEnabled ? 'translate-x-6' : ''
                }`} />
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Keyclick, send beep, and receive blip in retro and amber themes
            </p>
          </div>

          {/* Info Section */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-blue-400">
                  How to get your API key:
                </h3>
                <ol className="text-sm text-gray-300 space-y-1 list-decimal list-inside">
                  <li>Visit OpenRouter.ai and create a free account</li>
                  <li>Go to the API Keys section</li>
                  <li>Create a new API key</li>
                  <li>Copy and paste it above</li>
                </ol>
                <a
                  href="https://openrouter.ai/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 text-blue-400 hover:text-blue-300 text-sm"
                >
                  <span>Get API Key</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Privacy Note */}
          <div className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-3">
            <p>
              Your API key is stored locally in your browser and never sent to our servers.
              It&apos;s only used to communicate directly with OpenRouter&apos;s API.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
