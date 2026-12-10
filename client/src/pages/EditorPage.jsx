import { useState, useEffect, useRef, useCallback } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import {
  Send, Save, Download, Eye, Globe, Monitor, Tablet, Smartphone, Code, X, Undo2, Redo2,
  ImagePlus, Square, Copy, Link2, PencilLine, Sparkles, Loader2, EyeOff, Zap, Lock, RotateCw, History, ExternalLink
} from 'lucide-react'
import api from '../lib/api'
import { streamGeneration } from '../lib/generate'
import { compressImage } from '../lib/image'
import { STYLE_PRESETS, shareUrl } from '../lib/constants'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { editorScript } from '../lib/editorScript'
import PaywallModal from '../components/PaywallModal'

const MAX_HISTORY = 30
const MAX_IMAGES = 6

const previewBlockerScript = `
<script>
  document.addEventListener('click', function(e) {
    const link = e.target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('#') && href.length > 1) {
      e.preventDefault();
      try {
        const target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      } catch (err) {}
    } else {
      e.preventDefault();
    }
  });
  document.addEventListener('submit', function(e) { e.preventDefault(); });
</script>
`

const QUICK_CHANGES = [
  'Switch to a dark colour scheme',
  'Add a testimonials section',
  'Add a contact form',
  'Make the hero more eye-catching',
  'Add a pricing section',
  'Add an FAQ section',
]

const WELCOME_MESSAGE = { role: 'assistant', content: 'Hi! Describe your website and I will generate it for you!' }

// Works out the editor's starting state once: an opened project, a new prompt, or a saved draft.
function getInitialState(state) {
  const base = {
    messages: [WELCOME_MESSAGE],
    input: '',
    code: '',
    projectId: null,
    title: 'New Project',
    description: 'A custom website',
    isPublished: false,
    style: 'modern',
    autoStart: false,
    savedCode: null,
  }

  if (state?.code) {
    return {
      ...base,
      code: state.code,
      projectId: state.projectId || null,
      title: state.title || base.title,
      description: state.description || base.description,
      isPublished: Boolean(state.isPublished),
      savedCode: state.projectId ? state.code : null,
      messages: [{ role: 'assistant', content: 'Welcome back! Here is your website. Ask me for any changes.' }],
    }
  }

  if (state?.prompt) {
    // Each auto-start token runs once, even if the page is reloaded.
    const token = state.autoStart ? String(state.autoStart) : ''
    const alreadyRan = token && sessionStorage.getItem('webora_autostart') === token
    if (token) sessionStorage.setItem('webora_autostart', token)
    return {
      ...base,
      input: alreadyRan ? '' : state.prompt,
      style: state.style || base.style,
      autoStart: Boolean(token) && !alreadyRan,
      title: state.prompt.trim().split(/\s+/).slice(0, 4).join(' '),
    }
  }

  // A prompt typed before signing in is picked up again after login.
  const pending = sessionStorage.getItem('webora_pending_prompt')
  if (pending) {
    sessionStorage.removeItem('webora_pending_prompt')
    return { ...base, input: pending, autoStart: true, title: pending.trim().split(/\s+/).slice(0, 4).join(' ') }
  }

  try {
    const draft = JSON.parse(localStorage.getItem('webora_draft'))
    if (draft?.code) {
      return {
        ...base,
        code: draft.code,
        messages: draft.messages || base.messages,
        title: draft.title || base.title,
        description: draft.description || base.description,
        projectId: draft.projectId || null,
        isPublished: Boolean(draft.isPublished),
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

  const { token, user, refreshUser } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [messages, setMessages] = useState(initial.messages)
  const [input, setInput] = useState(initial.input)
  const [style, setStyle] = useState(initial.style)
  const [isGenerating, setIsGenerating] = useState(false)
  const [streamText, setStreamText] = useState('')
  const [activeModel, setActiveModel] = useState('')
  const [generatedCode, setGeneratedCode] = useState(initial.code)
  const [device, setDevice] = useState('desktop')
  const [isSaving, setIsSaving] = useState(false)
  const [projectId, setProjectId] = useState(initial.projectId)
  const [isPublished, setIsPublished] = useState(initial.isPublished)
  const [savedSnapshot, setSavedSnapshot] = useState(
    initial.savedCode ? { code: initial.savedCode, title: initial.title } : null
  )
  const [isEditMode, setIsEditMode] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const [showPaywall, setShowPaywall] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [versions, setVersions] = useState(null)
  const [restoringId, setRestoringId] = useState(null)
  const [websiteTitle, setWebsiteTitle] = useState(initial.title)
  const [websiteDescription, setWebsiteDescription] = useState(initial.description)
  const [uploadedImages, setUploadedImages] = useState([])
  const [previewKey, setPreviewKey] = useState(0)

  const [history, setHistory] = useState(initial.code ? [initial.code] : [])
  const [historyIndex, setHistoryIndex] = useState(initial.code ? 0 : -1)
  const historyIndexRef = useRef(historyIndex)
  const iframeRef = useRef(null)
  const abortRef = useRef(null)
  const streamBoxRef = useRef(null)
  const chatEndRef = useRef(null)
  const autoStartedRef = useRef(false)

  const hasUnsavedChanges = Boolean(generatedCode) && (
    !savedSnapshot || savedSnapshot.code !== generatedCode || savedSnapshot.title !== websiteTitle
  )

  useEffect(() => {
    historyIndexRef.current = historyIndex
  }, [historyIndex])

  const pushToHistory = useCallback((newCode) => {
    const index = historyIndexRef.current
    setGeneratedCode(newCode)
    setHistory(prev => [...prev.slice(0, index + 1), newCode].slice(-MAX_HISTORY))
    const nextIndex = Math.min(index + 1, MAX_HISTORY - 1)
    setHistoryIndex(nextIndex)
    historyIndexRef.current = nextIndex
  }, [])

  // Accept in-place text edits from the preview iframe.
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      if (event.data?.type === 'CONTENT_UPDATED' && typeof event.data.html === 'string') {
        pushToHistory(event.data.html)
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [pushToHistory])

  // Keep a local draft so a refresh doesn't lose work.
  useEffect(() => {
    if (!generatedCode) return
    try {
      localStorage.setItem('webora_draft', JSON.stringify({
        code: generatedCode,
        messages: messages.slice(-20),
        title: websiteTitle,
        description: websiteDescription,
        projectId,
        isPublished,
      }))
    } catch {
      // Storage full (large images); the draft is best-effort.
    }
  }, [generatedCode, messages, websiteTitle, websiteDescription, projectId, isPublished])

  // Auto-scroll the live code view and the chat.
  useEffect(() => {
    if (streamBoxRef.current) streamBoxRef.current.scrollTop = streamBoxRef.current.scrollHeight
  }, [streamText])
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isGenerating])

  // Warn before leaving with a generation running or unsaved work.
  useEffect(() => {
    const handler = (e) => {
      if (isGenerating || (hasUnsavedChanges && token)) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isGenerating, hasUnsavedChanges, token])

  // Stop any running generation when leaving the page.
  useEffect(() => () => abortRef.current?.abort(), [])

  const addMessage = (role, content) => setMessages(prev => [...prev, { role, content }])

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1)
      setGeneratedCode(history[historyIndex - 1])
    }
  }

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1)
      setGeneratedCode(history[historyIndex + 1])
    }
  }

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    const room = MAX_IMAGES - uploadedImages.length
    if (files.length > room) toast.info(`You can attach up to ${MAX_IMAGES} images.`)

    for (const file of files.slice(0, Math.max(room, 0))) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} is too large (max 10MB).`)
        continue
      }
      try {
        const url = await compressImage(file)
        setUploadedImages(prev => [...prev, { name: file.name, url }])
      } catch (err) {
        toast.error(err.message)
      }
    }
  }

  const runGeneration = useCallback(async (promptText) => {
    const prompt = promptText.trim()
    if (!prompt || isGenerating) return

    if (!token) {
      toast.info('Please sign in to generate websites.')
      if (!generatedCode) sessionStorage.setItem('webora_pending_prompt', prompt)
      navigate('/auth', { state: { from: '/editor' } })
      return
    }

    if (user && (user.credits ?? 0) < 1) {
      setShowPaywall(true)
      return
    }

    const isUpdate = Boolean(generatedCode)
    addMessage('user', prompt)
    setInput('')
    setIsGenerating(true)
    setStreamText('')
    setActiveModel('')
    setIsEditMode(false)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const result = await streamGeneration(
        { prompt, existingCode: generatedCode || null, images: uploadedImages, style },
        {
          signal: controller.signal,
          onStart: (model) => setActiveModel(model),
          onRetry: (model) => {
            setActiveModel(model)
            setStreamText('')
          },
          onDelta: (text) => setStreamText(prev => prev + text),
        }
      )

      pushToHistory(result.code)
      if (result.title) setWebsiteTitle(result.title)
      if (result.description) setWebsiteDescription(result.description)
      setUploadedImages([])
      addMessage('assistant', isUpdate
        ? 'Done! I have applied your changes. Anything else?'
        : 'Your website is ready! Preview it, edit text in place, or ask me for changes.')
    } catch (error) {
      if (controller.signal.aborted) {
        addMessage('assistant', 'Generation stopped. Your credit has been refunded.')
      } else if (error.status === 402) {
        addMessage('assistant', 'You have used all your credits. Top up to keep building. Your work so far is safe.')
        setShowPaywall(true)
      } else if (error.status === 401) {
        toast.error('Your session expired. Please sign in again.')
        navigate('/auth')
      } else {
        addMessage('assistant', error.message || 'Sorry, something went wrong. Please try again!')
      }
    } finally {
      abortRef.current = null
      setIsGenerating(false)
      setStreamText('')
      refreshUser()
    }
  }, [isGenerating, token, user, generatedCode, uploadedImages, style, navigate, toast, pushToHistory, refreshUser])

  // Navigation state is single-use: clear it so a page refresh restores the
  // saved draft instead of re-running the original prompt (and spending a credit).
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  // Start straight away when arriving from the home page with a prompt.
  useEffect(() => {
    if (initial.autoStart && initial.input && token && !autoStartedRef.current) {
      autoStartedRef.current = true
      runGeneration(initial.input)
    }
  }, [initial, token, runGeneration])

  const handleStop = () => abortRef.current?.abort()

  const handleSave = useCallback(async () => {
    if (!token) {
      navigate('/auth')
      return
    }
    if (!generatedCode) {
      toast.info('Generate a website first.')
      return
    }

    setIsSaving(true)
    const payload = {
      code: generatedCode,
      title: websiteTitle.trim() || 'Untitled Website',
      description: websiteDescription,
      prompt: websiteDescription,
    }

    try {
      if (projectId) {
        await api.put(`/projects/${projectId}`, payload)
      } else {
        const { data } = await api.post('/projects', payload)
        setProjectId(data._id)
      }
      setSavedSnapshot({ code: generatedCode, title: websiteTitle })
      toast.success('Project saved')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving project')
    } finally {
      setIsSaving(false)
    }
  }, [token, generatedCode, websiteTitle, websiteDescription, projectId, navigate, toast])

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleSave])

  const handleDownload = () => {
    if (!generatedCode) return toast.info('Generate a website first.')
    const blob = new Blob([generatedCode], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${(websiteTitle || 'website').trim().replace(/\s+/g, '-').toLowerCase()}.html`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handlePreview = () => {
    if (!generatedCode) return toast.info('Generate a website first.')
    const url = URL.createObjectURL(new Blob([generatedCode], { type: 'text/html' }))
    window.open(url, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`${label} copied to clipboard`)
    } catch {
      toast.error('Could not access the clipboard')
    }
  }

  const handlePublishToggle = async () => {
    if (!token) return navigate('/auth')
    if (!projectId || hasUnsavedChanges) {
      toast.info('Save your latest changes before publishing.')
      return
    }

    try {
      if (isPublished) {
        await api.put(`/projects/${projectId}/unpublish`)
        setIsPublished(false)
        toast.success('Site unpublished')
      } else {
        await api.put(`/projects/${projectId}/publish`)
        setIsPublished(true)
        copyText(shareUrl(projectId), 'Published! Share link')
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update publish status')
    }
  }

  const loadVersions = useCallback(async () => {
    if (!projectId) return
    setVersions(null)
    try {
      const { data } = await api.get(`/projects/${projectId}/versions`)
      setVersions(data)
    } catch {
      setVersions([])
      toast.error('Could not load version history')
    }
  }, [projectId, toast])

  const toggleHistory = () => {
    if (!projectId) {
      toast.info('Save your project to start tracking versions.')
      return
    }
    const next = !showHistory
    setShowHistory(next)
    if (next) {
      setShowCode(false)
      loadVersions()
    }
  }

  const previewVersion = async (versionId) => {
    try {
      const { data } = await api.get(`/projects/${projectId}/versions/${versionId}`)
      const url = URL.createObjectURL(new Blob([data.code], { type: 'text/html' }))
      window.open(url, '_blank', 'noopener')
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch {
      toast.error('Could not open that version')
    }
  }

  const restoreVersion = async (versionId) => {
    if (hasUnsavedChanges && !window.confirm('You have unsaved changes. Restore this version anyway?')) return
    setRestoringId(versionId)
    try {
      const { data } = await api.post(`/projects/${projectId}/versions/${versionId}/restore`)
      pushToHistory(data.code)
      setSavedSnapshot({ code: data.code, title: websiteTitle })
      toast.success('Version restored')
      loadVersions()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not restore version')
    } finally {
      setRestoringId(null)
    }
  }

  const handleDeviceChange = (newDevice) => {
    document.activeElement?.blur()
    setDevice(newDevice)
  }

  const deviceWidth = device === 'mobile' ? 'w-[390px]' : device === 'tablet' ? 'w-[768px]' : 'w-full'

  const getPreviewCode = () => {
    if (!generatedCode) return ''
    const script = isEditMode
      ? editorScript.replace('<script>', '<script data-editor-script="true">')
      : previewBlockerScript
    return /<\/body>/i.test(generatedCode)
      ? generatedCode.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${script}</body>`)
      : generatedCode + script
  }

  const saveStatus = !generatedCode
    ? 'Nothing to save yet'
    : hasUnsavedChanges
      ? (projectId ? 'Unsaved changes' : 'Not saved yet')
      : isPublished ? 'Saved · Published' : 'All changes saved'

  const shortModel = activeModel.split('/').pop()?.replace(':free', '')

  return (
    <div className="h-screen bg-gray-950 flex flex-col">

      {/* TOP BAR */}
      <div className="flex items-center justify-between gap-3 px-4 h-14 bg-gray-950/80 backdrop-blur-xl border-b border-gray-800/80 z-50 relative">

        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            onClick={(e) => {
              if (isGenerating && !window.confirm('Your website is still generating. Leave anyway?')) {
                e.preventDefault()
              }
            }}
            className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/20"
            title="Back to home"
          >
            <Zap className="w-4 h-4 text-white" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-1 group">
              <input
                value={websiteTitle}
                onChange={(e) => setWebsiteTitle(e.target.value.slice(0, 80))}
                aria-label="Project title"
                className="bg-transparent text-white text-sm font-medium outline-none border-b border-transparent focus:border-blue-500 w-40 sm:w-56 truncate"
              />
              <PencilLine className="w-3 h-3 text-gray-600 group-hover:text-gray-400" />
            </div>
            <p className={`text-[11px] flex items-center gap-1.5 ${hasUnsavedChanges ? 'text-amber-400' : 'text-gray-500'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${hasUnsavedChanges ? 'bg-amber-400' : isPublished ? 'bg-green-400' : 'bg-gray-500'}`} />
              {saveStatus}
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-1 bg-gray-900/80 border border-gray-800 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setIsEditMode(!isEditMode)}
            disabled={!generatedCode || isGenerating}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition text-sm disabled:opacity-40 ${
              isEditMode ? 'bg-emerald-600 text-white shadow shadow-emerald-500/30' : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
            title="Click any text in the preview to edit it"
          >
            <PencilLine className="w-3.5 h-3.5" />
            {isEditMode ? 'Editing' : 'Edit text'}
          </button>
          <button type="button" onClick={handleUndo} disabled={historyIndex <= 0 || isGenerating} title="Undo"
            className="p-2 rounded-lg transition text-gray-400 hover:text-white disabled:opacity-30">
            <Undo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={handleRedo} disabled={historyIndex >= history.length - 1 || isGenerating} title="Redo"
            className="p-2 rounded-lg transition text-gray-400 hover:text-white disabled:opacity-30">
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => { setShowCode(!showCode); setShowHistory(false) }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition text-sm ${
              showCode ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <Code className="w-4 h-4" />
            Code
          </button>
          <button
            type="button"
            onClick={toggleHistory}
            title="Version history"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition text-sm ${
              showHistory ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span className="hidden xl:inline">History</span>
          </button>
          {[['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]].map(([name, Icon]) => (
            <button
              key={name}
              type="button"
              title={`${name} preview`}
              onClick={() => handleDeviceChange(name)}
              className={`p-1.5 rounded-lg transition ${device === name ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <button type="button" onClick={handleSave} disabled={isSaving || isGenerating} title="Save (Ctrl+S)"
            className="flex items-center gap-2 text-gray-400 hover:text-white px-3 py-2 rounded-lg transition disabled:opacity-50">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span className="hidden lg:inline">{isSaving ? 'Saving...' : 'Save'}</span>
          </button>
          <button type="button" onClick={handlePreview} title="Open preview in a new tab"
            className="flex items-center gap-2 text-gray-400 hover:text-white px-3 py-2 rounded-lg transition">
            <Eye className="w-4 h-4" />
            <span className="hidden lg:inline">Preview</span>
          </button>
          <button type="button" onClick={handleDownload} title="Download HTML"
            className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 rounded-lg transition">
            <Download className="w-4 h-4" />
            <span className="hidden lg:inline">Download</span>
          </button>
          {isPublished && projectId && (
            <button type="button" onClick={() => copyText(shareUrl(projectId), 'Share link')} title="Copy share link"
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 rounded-lg transition">
              <Link2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handlePublishToggle}
            className={`flex items-center gap-2 text-white text-sm font-medium px-3.5 py-2 rounded-lg transition ${
              isPublished ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-lg shadow-blue-600/20'
            }`}
          >
            {isPublished ? <EyeOff className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
            <span className="hidden sm:inline">{isPublished ? 'Unpublish' : 'Publish'}</span>
          </button>
        </div>
      </div>

      {/* MAIN */}
      <div className="flex flex-1 overflow-hidden">

        {/* CHAT */}
        <div className="w-80 xl:w-96 bg-gray-900/60 border-r border-gray-800/80 flex flex-col flex-shrink-0">
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
            {messages.map((msg, index) => (
              <div key={index} className={`flex gap-2 animate-fade-in ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role !== 'user' && (
                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </span>
                )}
                <div className={`max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl rounded-br-md shadow-lg shadow-blue-900/30'
                    : 'bg-gray-800/70 border border-gray-700/50 text-gray-200 rounded-2xl rounded-tl-md'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}

            {isGenerating && (
              <div className="flex gap-2 justify-start animate-fade-in">
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
                </span>
                <div className="bg-gray-800/70 border border-gray-700/50 px-3.5 py-2.5 rounded-2xl rounded-tl-md text-sm flex flex-col gap-1">
                  <span className="text-shimmer font-medium">
                    {streamText ? 'Writing your website...' : 'Thinking...'}
                  </span>
                  <span className="text-xs text-gray-500">
                    {shortModel ? `Model: ${shortModel}` : 'Connecting to AI'}
                    {streamText ? ` · ${(streamText.length / 1000).toFixed(1)}k chars` : ''}
                  </span>
                </div>
              </div>
            )}

            {!isGenerating && generatedCode && (
              <div className="flex flex-wrap gap-2 pt-1 pl-9">
                {QUICK_CHANGES.map((change) => (
                  <button
                    key={change}
                    type="button"
                    onClick={() => runGeneration(change)}
                    className="text-xs text-gray-300 bg-gray-900 hover:bg-gray-800 hover:text-white border border-gray-700/70 hover:border-blue-500/50 rounded-full px-3 py-1 transition"
                  >
                    {change}
                  </button>
                ))}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {uploadedImages.length > 0 && (
            <div className="flex flex-wrap gap-2 px-4 pb-2">
              {uploadedImages.map((img, i) => (
                <div key={i} className="relative">
                  <img src={img.url} className="w-12 h-12 rounded object-cover" alt={img.name} />
                  <button
                    type="button"
                    onClick={() => setUploadedImages(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-xs flex items-center justify-center"
                    aria-label={`Remove ${img.name}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 border-t border-gray-800/80 flex flex-col gap-2">
            {!generatedCode && (
              <div className="flex flex-wrap gap-1">
                {STYLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setStyle(preset.id)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition ${
                      style === preset.id
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'border-gray-700 text-gray-400 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-end gap-2 bg-gray-950 border border-gray-800 focus-within:border-blue-500/60 focus-within:ring-2 focus-within:ring-blue-500/15 rounded-xl px-3 py-2 transition">
              <label className="cursor-pointer text-gray-400 hover:text-white transition flex-shrink-0 pb-2" title="Attach images">
                <ImagePlus className="w-4 h-4" />
                <input type="file" accept="image/*" multiple hidden onChange={handleImageUpload} />
              </label>
              <textarea
                className="flex-1 bg-transparent text-white text-sm outline-none resize-none placeholder-gray-500 max-h-40"
                placeholder={generatedCode ? 'Ask for a change...' : 'Describe your website...'}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    runGeneration(input)
                  }
                }}
                rows={3}
              />
              {isGenerating ? (
                <button type="button" onClick={handleStop} aria-label="Stop generating" title="Stop"
                  className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition flex-shrink-0">
                  <Square className="w-4 h-4" />
                </button>
              ) : (
                <button type="button" onClick={() => runGeneration(input)} disabled={!input.trim()} aria-label="Send"
                  className="bg-gradient-to-br from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white p-2 rounded-lg transition flex-shrink-0 disabled:opacity-40">
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-[11px] text-gray-600">Each generation uses 1 credit · Shift+Enter for a new line</p>
          </div>
        </div>

        {/* PREVIEW */}
        <div className="flex-1 bg-gray-950 bg-dots flex items-center justify-center overflow-auto relative p-4">
          {generatedCode ? (
            <div className={`${deviceWidth} max-w-full h-full transition-all duration-300 relative mx-auto flex flex-col rounded-xl overflow-hidden border border-gray-800 shadow-2xl shadow-black/50`}>
              <div className="flex items-center gap-3 px-3 h-9 bg-gray-900 border-b border-gray-800 flex-shrink-0">
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
                </div>
                <div className="flex-1 flex items-center justify-center gap-1.5 text-[11px] text-gray-400 bg-gray-950 border border-gray-800 rounded-md h-6 px-3 truncate">
                  <Lock className="w-3 h-3 text-gray-500 flex-shrink-0" />
                  <span className="truncate">{isPublished && projectId ? shareUrl(projectId).replace(/^https?:\/\//, '') : 'preview.webora.app'}</span>
                </div>
                <button type="button" onClick={() => setPreviewKey(k => k + 1)} title="Reload preview" className="text-gray-500 hover:text-white">
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
              <iframe
                key={previewKey}
                ref={iframeRef}
                srcDoc={getPreviewCode()}
                className="w-full flex-1 border-0 bg-white"
                title="preview"
                sandbox="allow-scripts allow-modals"
              />
            </div>
          ) : !isGenerating ? (
            <div className="flex flex-col items-center justify-center text-center px-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-blue-500/20 flex items-center justify-center mb-4 shadow-2xl shadow-blue-900/30">
                <Sparkles className="w-8 h-8 text-blue-400" />
              </div>
              <p className="text-gray-300 text-lg font-medium">No website generated yet</p>
              <p className="text-gray-600 text-sm mt-1">Pick a style and describe your website in the chat.</p>
            </div>
          ) : null}

          {/* Live code stream while the AI writes */}
          {isGenerating && (
            <div className={`absolute inset-0 flex items-center justify-center p-6 ${generatedCode ? 'bg-gray-950/80 backdrop-blur-sm' : ''}`}>
              <div className="w-full max-w-3xl h-full max-h-[600px] bg-gray-900/95 border border-gray-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl shadow-blue-950/40 ring-1 ring-blue-500/10">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800">
                  <span className="w-3 h-3 rounded-full bg-red-500/70" />
                  <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
                  <span className="w-3 h-3 rounded-full bg-green-500/70" />
                  <span className="ml-3 text-xs text-gray-400 flex items-center gap-2 flex-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    {streamText ? 'Writing index.html' : 'Waiting for the AI to start writing...'}
                  </span>
                  {streamText && (
                    <span className="text-[11px] text-gray-500 font-mono">{streamText.split('\n').length} lines</span>
                  )}
                </div>
                <pre ref={streamBoxRef} className="flex-1 overflow-auto p-4 text-xs text-green-300/90 font-mono whitespace-pre-wrap">
                  {streamText || ' '}
                  <span className="inline-block w-2 h-4 bg-green-400 animate-pulse align-middle" />
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* VERSION HISTORY */}
        {showHistory && (
          <div className="w-80 bg-gray-900/60 border-l border-gray-800/80 flex flex-col animate-fade-in">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <div>
                <h3 className="text-white text-sm font-medium">Version history</h3>
                <p className="text-[11px] text-gray-500">A snapshot is kept every time you save (last 25)</p>
              </div>
              <button type="button" onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-white transition" title="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {!versions ? (
                <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 rounded-xl bg-gray-800/40 animate-pulse" />)}</div>
              ) : versions.length === 0 ? (
                <p className="text-sm text-gray-500 p-2">No saved versions yet.</p>
              ) : (
                <ol className="relative border-l border-gray-800 ml-2">
                  {versions.map((v, i) => (
                    <li key={v._id} className="ml-4 mb-3">
                      <span className={`absolute -left-[5px] mt-4 w-2.5 h-2.5 rounded-full ${i === 0 ? 'bg-blue-500 ring-4 ring-blue-500/20' : 'bg-gray-700'}`} />
                      <div className="rounded-xl border border-gray-800 bg-gray-950/60 p-3 hover:border-gray-700 transition">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm text-white font-medium">
                            {new Date(v.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                          </p>
                          {i === 0 && <span className="text-[10px] font-semibold text-blue-300 bg-blue-500/10 rounded-full px-2 py-0.5">Latest</span>}
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5 truncate">{v.title} · {(v.size / 1024).toFixed(1)} KB</p>
                        <div className="flex gap-2 mt-2.5">
                          <button type="button" onClick={() => previewVersion(v._id)}
                            className="flex items-center gap-1 text-xs text-gray-300 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-md px-2 py-1 transition">
                            <ExternalLink className="w-3 h-3" /> Preview
                          </button>
                          {i !== 0 && (
                            <button type="button" onClick={() => restoreVersion(v._id)} disabled={restoringId !== null}
                              className="flex items-center gap-1 text-xs text-white bg-blue-600 hover:bg-blue-500 rounded-md px-2 py-1 transition disabled:opacity-50">
                              {restoringId === v._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCw className="w-3 h-3" />} Restore
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}

        {/* CODE PANEL */}
        {showCode && (
          <div className="w-[480px] max-w-[45vw] bg-gray-900/60 border-l border-gray-800/80 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <h3 className="text-white text-sm font-medium">Source Code</h3>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => copyText(generatedCode, 'Code')} disabled={!generatedCode}
                  className="text-gray-400 hover:text-white transition disabled:opacity-40" title="Copy code">
                  <Copy className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setShowCode(false)} className="text-gray-400 hover:text-white transition" title="Close">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto p-4 text-xs text-gray-300 whitespace-pre-wrap font-mono">
              <code>{generatedCode || 'No code generated yet'}</code>
            </pre>
          </div>
        )}
      </div>
      <PaywallModal open={showPaywall} onClose={() => setShowPaywall(false)} />
    </div>
  )
}

export default EditorPage
