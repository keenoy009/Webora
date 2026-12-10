import { useState, useEffect, useRef, useCallback } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import api from '../lib/api'
import { Send, Save, Download, Eye, Globe, Monitor, Tablet, Smartphone, Code, X, Undo2, Redo2, ImagePlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { editorScript } from '../editorScript'

const previewBlockerScript = `
<script>
  document.addEventListener('DOMContentLoaded', function() {
    document.addEventListener('click', function(e) {
      const link = e.target.closest('a');
      if (link) {
        e.preventDefault();
        const href = link.getAttribute('href');
        if (href && href.length > 1 && href.startsWith('#')) {
          try {
            const target = document.querySelector(href);
            if (target) {
              target.scrollIntoView({ behavior: 'smooth' });
            }
          } catch (err) {
            console.log('Invalid selector:', href);
          }
        }
      }
    });

    document.addEventListener('submit', function(e) {
      e.preventDefault();
    });
  });
</script>
`

const WELCOME_MESSAGE = { role: 'assistant', content: 'Hi! Describe your website and I will generate it for you!' }

// Works out the editor's starting state once: an opened project, a new prompt, or a saved draft.
function getInitialState(state) {
  const base = {
    messages: [WELCOME_MESSAGE],
    input: '',
    code: '',
    projectId: null,
    title: 'New Project',
    description: 'A custom website'
  }

  if (state?.code) {
    return {
      ...base,
      code: state.code,
      projectId: state.projectId || null,
      title: state.title || base.title,
      messages: [{ role: 'assistant', content: 'Welcome back! Here is your saved website.' }]
    }
  }

  if (state?.prompt) {
    return {
      ...base,
      input: state.prompt,
      title: state.prompt.trim().split(/\s+/).slice(0, 4).join(' ')
    }
  }

  try {
    const draft = JSON.parse(localStorage.getItem('webora_draft'))
    if (draft) {
      return {
        ...base,
        code: draft.code || '',
        messages: draft.messages || base.messages,
        title: draft.title || base.title,
        description: draft.description || base.description,
        projectId: draft.projectId || null
      }
    }
  } catch {
    localStorage.removeItem('webora_draft')
  }
  return base
}

function EditorPage() {
  const location = useLocation()
  const [initial] = useState(() => getInitialState(location.state))

  const { token, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [messages, setMessages] = useState(initial.messages)
  const [input, setInput] = useState(initial.input)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedCode, setGeneratedCode] = useState(initial.code)
  const [device, setDevice] = useState('desktop')
  const [isSaving, setIsSaving] = useState(false)
  const [projectId, setProjectId] = useState(initial.projectId)
  const [isEditMode, setIsEditMode] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const [websiteTitle, setWebsiteTitle] = useState(initial.title)
  const [websiteDescription, setWebsiteDescription] = useState(initial.description)
  const [uploadedImages, setUploadedImages] = useState([])

  const [history, setHistory] = useState(initial.code ? [initial.code] : [])
  const [historyIndex, setHistoryIndex] = useState(initial.code ? 0 : -1)
  const historyIndexRef = useRef(historyIndex)
  const iframeRef = useRef(null)

  useEffect(() => {
    historyIndexRef.current = historyIndex
  }, [historyIndex])

  const pushToHistory = useCallback((newCode) => {
    const index = historyIndexRef.current
    setGeneratedCode(newCode)
    setHistory(prev => [...prev.slice(0, index + 1), newCode])
    setHistoryIndex(index + 1)
    historyIndexRef.current = index + 1
  }, [])

  useEffect(() => {
    const handleMessage = (event) => {
      // Only accept edits coming from our own preview iframe.
      if (event.source !== iframeRef.current?.contentWindow) return
      if (event.data?.type === 'CONTENT_UPDATED' && typeof event.data.html === 'string') {
        pushToHistory(event.data.html)
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [pushToHistory])

  useEffect(() => {
    if (generatedCode) {
      localStorage.setItem('webora_draft', JSON.stringify({
        code: generatedCode,
        messages,
        title: websiteTitle,
        description: websiteDescription,
        projectId
      }))
    }
  }, [generatedCode, messages, websiteTitle, websiteDescription, projectId])

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      setHistoryIndex(newIndex)
      setGeneratedCode(history[newIndex])
    }
  }

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1
      setHistoryIndex(newIndex)
      setGeneratedCode(history[newIndex])
    }
  }

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files)
    files.forEach(file => {
      if (file.size > 2 * 1024 * 1024) {
        alert(`${file.name} is too large (max 2MB).`)
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        setUploadedImages(prev => [...prev, { name: file.name, url: reader.result }])
      }
      reader.readAsDataURL(file)
    })
  }

  const removeImage = (index) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index))
  }

  const handleSend = () => {
    if (!input.trim() || isGenerating) return

    if (!token) {
      navigate('/auth')
      return
    }

    const userMessage = { role: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    const currentPrompt = input
    const isUpdate = Boolean(generatedCode)
    setInput('')
    setIsGenerating(true)

    api.post('/generate', {
      prompt: currentPrompt,
      existingCode: generatedCode || null,
      images: uploadedImages
    })
      .then((response) => {
        pushToHistory(response.data.code)

        if (response.data.title) {
          setWebsiteTitle(response.data.title)
        }
        if (response.data.description) {
          setWebsiteDescription(response.data.description)
        }

        const aiMessage = {
          role: 'assistant',
          content: isUpdate
            ? 'I have updated your website with the requested changes!'
            : 'I have created your website! You can now preview it and request any changes.'
        }
        setMessages(prev => [...prev, aiMessage])
        setUploadedImages([])
        refreshUser()
      })
      .catch((error) => {
        console.error(error)
        if (error.response?.status === 401) {
          navigate('/auth')
          return
        }
        const errorMsg = error.response?.data?.message || 'Sorry, something went wrong. Please try again!'
        setMessages(prev => [...prev, { role: 'assistant', content: errorMsg }])
        refreshUser()
      })
      .finally(() => setIsGenerating(false))
  }

  const handleSave = async () => {
    if (!token) {
      navigate('/auth')
      return
    }

    if (!generatedCode) {
      alert('Please generate a website first!')
      return
    }

    setIsSaving(true)

    try {
      if (projectId) {
        await api.put(`/projects/${projectId}`, {
          code: generatedCode,
          prompt: websiteDescription,
          title: websiteTitle
        })
      } else {
        const response = await api.post('/projects', {
          title: websiteTitle,
          prompt: websiteDescription,
          code: generatedCode
        })
        setProjectId(response.data._id)
      }

      alert('Project saved successfully!')
      localStorage.removeItem('webora_draft')

    } catch (error) {
      console.error(error)
      alert(error.response?.data?.message || 'Error saving project')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDownload = () => {
    if (!generatedCode) {
      alert('Please generate a website first!')
      return
    }

    const blob = new Blob([generatedCode], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${(websiteTitle || 'website').trim().replace(/\s+/g, '-').toLowerCase()}.html`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handlePreview = () => {
    if (!generatedCode) {
      alert('Please generate a website first!')
      return
    }

    const blob = new Blob([generatedCode], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  const handlePublish = async () => {
    if (!token) {
      navigate('/auth')
      return
    }

    if (!projectId) {
      alert('Please save your project first before publishing!')
      return
    }

    try {
      await api.put(`/projects/${projectId}/publish`)
      alert('Project published successfully! It will now show in Community.')
    } catch (error) {
      console.error(error)
      alert(error.response?.data?.message || 'Error publishing project')
    }
  }

  const handleDeviceChange = (newDevice) => {
    if (document.activeElement) {
      document.activeElement.blur()
    }
    setDevice(newDevice)
  }

  const getDeviceWidth = () => {
    if (device === 'mobile') return 'w-96'
    if (device === 'tablet') return 'w-[768px]'
    return 'w-full'
  }

  const getPreviewCode = () => {
    if (!generatedCode) return ''
    
    if (isEditMode) {
      const scriptWithTag = editorScript.replace('<script>', '<script data-editor-script="true">')
      return generatedCode.replace('</body>', scriptWithTag + '</body>')
    }
    
    return generatedCode.replace('</body>', previewBlockerScript + '</body>')
  }

  return (
    <div className="h-screen bg-gray-950 flex flex-col">

      {/* TOP NAVBAR */}
      <div className="flex items-center justify-between px-6 py-3 bg-gray-900 border-b border-gray-800 z-50 relative">
        
        <div className="flex items-center gap-3">
          <Link 
            to="/" 
            onClick={(e) => {
              if (isGenerating) {
                const confirmLeave = window.confirm('Your website is still generating. If you leave now, you may lose this generation. Continue anyway?')
                if (!confirmLeave) {
                  e.preventDefault()
                }
              }
            }}
            className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
          >
            W
          </Link>
          <div>
            <p className="text-white text-sm font-medium capitalize">{websiteTitle}</p>
            <p className="text-gray-500 text-xs">Previewing last saved version</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsEditMode(!isEditMode)
            }}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition text-sm ${
              isEditMode ? 'bg-green-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {isEditMode ? 'Editing ON' : 'Edit Mode'}
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            className="p-2 rounded-lg transition text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            className="p-2 rounded-lg transition text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowCode(!showCode)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition text-sm ${
              showCode ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            <Code className="w-4 h-4" />
            View Code
          </button>

          <button
            type="button"
            onClick={() => handleDeviceChange('desktop')}
            className={`p-2 rounded-lg transition ${device === 'desktop' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDeviceChange('tablet')}
            className={`p-2 rounded-lg transition ${device === 'tablet' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDeviceChange('mobile')}
            className={`p-2 rounded-lg transition ${device === 'mobile' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button 
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 text-gray-400 hover:text-white px-3 py-2 rounded-lg transition"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save'}
          </button>
          <button 
            type="button"
            onClick={handlePreview}
            className="flex items-center gap-2 text-gray-400 hover:text-white px-3 py-2 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
            Preview
          </button>
          <button 
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 rounded-lg transition"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
          <button 
            type="button"
            onClick={handlePublish}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg transition"
          >
            <Globe className="w-4 h-4" />
            Publish
          </button>
        </div>

      </div>

      {/* MAIN CONTENT */}
      <div className="flex flex-1 overflow-hidden">

        {/* LEFT SIDEBAR - Chat */}
        <div className="w-80 bg-gray-900 border-r border-gray-800 flex flex-col">
          
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-xs px-4 py-2 rounded-2xl text-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-300'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}

            {isGenerating && (
              <div className="flex justify-start">
                <div className="bg-gray-800 text-gray-300 px-4 py-2 rounded-2xl text-sm animate-pulse">
                  Generating your website...
                </div>
              </div>
            )}
          </div>

          {uploadedImages.length > 0 && (
            <div className="flex flex-wrap gap-2 px-4 pb-2">
              {uploadedImages.map((img, i) => (
                <div key={i} className="relative">
                  <img src={img.url} className="w-12 h-12 rounded object-cover" alt="upload" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-xs flex items-center justify-center"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 border-t border-gray-800">
            <div className="flex items-center gap-2 bg-gray-800 rounded-xl px-3 py-2">
              <label className="cursor-pointer text-gray-400 hover:text-white transition flex-shrink-0">
                <ImagePlus className="w-4 h-4" />
                <input type="file" accept="image/*" multiple hidden onChange={handleImageUpload} />
              </label>
              <textarea
                className="flex-1 bg-transparent text-white text-sm outline-none resize-none placeholder-gray-500"
                placeholder="Describe your website or request changes..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend()
                  }
                }}
                rows={2}
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={isGenerating}
                aria-label="Send"
                className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition flex-shrink-0 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

       {/* MIDDLE - Preview */}
<div className="flex-1 bg-gray-950 flex items-center justify-center overflow-auto relative">
  {generatedCode ? (
    <div className={`${getDeviceWidth()} h-full transition-all duration-300 relative`}>
      {!isEditMode && (
        <div className="absolute inset-0 z-10" />
      )}
      {/* No allow-same-origin: generated code must not reach the app's storage or token. */}
      <iframe
        ref={iframeRef}
        srcDoc={getPreviewCode()}
        className="w-full h-full border-0 bg-white"
        title="preview"
        sandbox="allow-scripts allow-modals"
      />
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center text-center">
      <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center justify-center mb-4">
        <Globe className="w-8 h-8 text-gray-600" />
      </div>
      <p className="text-gray-400 text-lg font-medium">No website generated yet</p>
      <p className="text-gray-600 text-sm mt-1">Describe your website in the chat to get started!</p>
    </div>
  )}
</div>

        {/* RIGHT - Code Panel */}
        {showCode && (
          <div className="w-[500px] bg-gray-900 border-l border-gray-800 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <h3 className="text-white text-sm font-medium">Source Code</h3>
              <button
                type="button"
                onClick={() => setShowCode(false)}
                className="text-gray-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-4 text-xs text-gray-300 whitespace-pre-wrap">
              <code>{generatedCode || 'No code generated yet'}</code>
            </pre>
          </div>
        )}

      </div>
    </div>
  )
}

export default EditorPage