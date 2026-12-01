import { Bot, User, Copy, Check, Edit2 } from 'lucide-react'
import { useState, useEffect, type ReactNode } from 'react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface ChatMessageProps {
  message: Message
  onEdit?: (messageId: string, newContent: string) => void
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false)

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div className="my-3 rounded-lg overflow-hidden bg-black/30 border border-white/10">
      <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/10">
        <span className="text-xs text-gray-500 uppercase font-mono">{lang || 'text'}</span>
        <button
          onClick={copyCode}
          className="text-gray-400 hover:text-white transition-colors text-xs flex items-center gap-1"
        >
          {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs font-mono text-gray-300 whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function renderInline(text: string): ReactNode {
  const result: Array<string | JSX.Element> = []
  const regex = /(\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\))/g
  let lastIndex = 0
  let match
  let key = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      result.push(text.slice(lastIndex, match.index))
    }

    if (match[0].startsWith('**')) {
      result.push(<strong key={key++} className="font-semibold">{match[2] ?? ''}</strong>)
    } else if (match[0].startsWith('`')) {
      result.push(
        <code key={key++} className="bg-white/10 px-1.5 py-0.5 rounded text-xs font-mono text-emerald-300">
          {match[3] ?? ''}
        </code>
      )
    } else {
      result.push(
        <a key={key++} href={match[5] ?? '#'} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
          {match[4] ?? ''}
        </a>
      )
    }

    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    result.push(text.slice(lastIndex))
  }

  return result
}

function renderTextBlock(text: string): JSX.Element {
  const lines = text.split('\n')
  const nodes: ReactNode[] = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line === '') {
      i++
      continue
    }

    if (line.startsWith('### ')) {
      nodes.push(
        <h3 key={key++} className="text-base font-semibold mt-4 mb-2 text-white">
          {renderInline(line.slice(4))}
        </h3>
      )
      i++
    } else if (line.startsWith('## ')) {
      nodes.push(
        <h2 key={key++} className="text-lg font-semibold mt-4 mb-2 text-white">
          {renderInline(line.slice(3))}
        </h2>
      )
      i++
    } else if (line.startsWith('# ')) {
      nodes.push(
        <h1 key={key++} className="text-xl font-bold mt-4 mb-3 text-white">
          {renderInline(line.slice(2))}
        </h1>
      )
      i++
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      const items: ReactNode[] = []
      let j = 0
      while (i < lines.length && (lines[i].startsWith('- ') || lines[i].startsWith('* '))) {
        items.push(<li key={j++}>{renderInline(lines[i].slice(2))}</li>)
        i++
      }
      nodes.push(
        <ul key={key++} className="list-disc ml-4 my-2 space-y-1 text-sm">
          {items}
        </ul>
      )
    } else if (/^\d+\.\s/.test(line)) {
      const items: ReactNode[] = []
      let j = 0
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        items.push(<li key={j++}>{renderInline(lines[i].replace(/^\d+\.\s/, ''))}</li>)
        i++
      }
      nodes.push(
        <ol key={key++} className="list-decimal ml-4 my-2 space-y-1 text-sm">
          {items}
        </ol>
      )
    } else {
      nodes.push(
        <p key={key++} className="text-sm leading-relaxed mb-2">
          {renderInline(line)}
        </p>
      )
      i++
    }
  }

  return <>{nodes}</>
}

function renderMarkdown(content: string): JSX.Element {
  const segments: ReactNode[] = []
  const codeBlockRegex = /```([\w]*)\n([\s\S]*?)```/g
  let lastIndex = 0
  let match
  let key = 0

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push(
        <span key={key++}>{renderTextBlock(content.slice(lastIndex, match.index))}</span>
      )
    }
    segments.push(
      <CodeBlock key={key++} lang={match[1] || ''} code={match[2].replace(/\n$/, '')} />
    )
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < content.length) {
    segments.push(
      <span key={key++}>{renderTextBlock(content.slice(lastIndex))}</span>
    )
  }

  return <>{segments}</>
}

export default function ChatMessage({ message, onEdit }: ChatMessageProps) {
  const [copied, setCopied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(message.content)
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text: ', err)
    }
  }

  const formatTime = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    return `${hours}:${minutes}`
  }

  const handleEdit = () => {
    if (onEdit && editContent.trim() !== message.content) {
      onEdit(message.id, editContent.trim())
    }
    setIsEditing(false)
  }

  const handleCancelEdit = () => {
    setEditContent(message.content)
    setIsEditing(false)
  }

  if (message.role === 'assistant') {
    return (
      <div className="group w-full px-4 py-6 border-b border-white/5 animate-message-in">
        <div className="max-w-3xl mx-auto flex gap-4">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm leading-relaxed text-gray-100">
              {renderMarkdown(message.content)}
            </div>
            <div className="flex items-center gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-xs text-gray-500">
                {isClient ? formatTime(message.timestamp) : '--:--'}
              </span>
              <button
                onClick={copyToClipboard}
                className="text-gray-500 hover:text-white transition-colors"
                title="Copy message"
              >
                {copied ? (
                  <Check className="w-3 h-3 text-green-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="group w-full px-4 py-6 bg-white/[0.03] animate-message-in">
      <div className="max-w-3xl mx-auto flex gap-4">
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                rows={3}
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleEdit}
                  className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-xs font-medium transition-colors text-white"
                >
                  Save
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="px-3 py-1 bg-gray-600 hover:bg-gray-700 rounded text-xs font-medium transition-colors text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-gray-100 whitespace-pre-wrap">
                {message.content}
              </p>
              <div className="flex items-center justify-end gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-xs text-gray-500">
                  {isClient ? formatTime(message.timestamp) : '--:--'}
                </span>
                {onEdit && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-gray-500 hover:text-white transition-colors"
                    title="Edit message"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
          <User className="w-4 h-4 text-white" />
        </div>
      </div>
    </div>
  )
}
