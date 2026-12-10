import { useState, useEffect, useMemo } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { Plus, Trash2, Copy, Search, Globe, Link2, ExternalLink, FolderOpen, Eye, Coins } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import api from '../lib/api'
import { shareUrl } from '../lib/constants'

const timeAgo = (date) => {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000)
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of units) {
    const n = Math.floor(seconds / size)
    if (n >= 1) return `${n} ${unit}${n > 1 ? 's' : ''} ago`
  }
  return 'just now'
}

function ProjectsPage() {
  const navigate = useNavigate()
  const { token, user } = useAuth()
  const toast = useToast()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (!token) {
      navigate('/auth', { state: { from: '/projects' } })
      return
    }

    api.get('/projects')
      .then((response) => setProjects(response.data))
      .catch(() => toast.error('Could not load your projects'))
      .finally(() => setLoading(false))
  }, [token, navigate, toast])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects.filter((p) => {
      if (filter === 'published' && !p.isPublished) return false
      if (filter === 'drafts' && p.isPublished) return false
      return !q || p.title.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)
    })
  }, [projects, query, filter])

  const openProject = (project) => {
    navigate('/editor', {
      state: {
        projectId: project._id,
        title: project.title,
        description: project.description || project.prompt,
        code: project.code,
        isPublished: project.isPublished,
      }
    })
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project? This cannot be undone.')) return
    try {
      await api.delete(`/projects/${id}`)
      setProjects(prev => prev.filter(p => p._id !== id))
      toast.success('Project deleted')
    } catch {
      toast.error('Could not delete the project')
    }
  }

  const handleDuplicate = async (id) => {
    try {
      const { data } = await api.post(`/projects/${id}/duplicate`)
      setProjects(prev => [data, ...prev])
      toast.success('Project duplicated')
    } catch {
      toast.error('Could not duplicate the project')
    }
  }

  const togglePublish = async (project) => {
    const action = project.isPublished ? 'unpublish' : 'publish'
    try {
      await api.put(`/projects/${project._id}/${action}`)
      setProjects(prev => prev.map(p => p._id === project._id ? { ...p, isPublished: !p.isPublished } : p))
      toast.success(project.isPublished ? 'Unpublished' : 'Published to the community')
    } catch {
      toast.error(`Could not ${action} the project`)
    }
  }

  const copyLink = async (id) => {
    try {
      await navigator.clipboard.writeText(shareUrl(id))
      toast.success('Share link copied')
    } catch {
      toast.error('Could not access the clipboard')
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-10 w-full">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">My Projects</h1>
            <p className="text-gray-500 text-sm">{projects.length} project{projects.length === 1 ? '' : 's'}</p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { icon: FolderOpen, label: 'Projects', value: projects.length },
            { icon: Globe, label: 'Published', value: projects.filter(p => p.isPublished).length },
            { icon: Eye, label: 'Total views', value: projects.reduce((sum, p) => sum + (p.views || 0), 0) },
            { icon: Coins, label: 'Credits left', value: user?.credits ?? 0 },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
              <div className="flex items-center gap-2 text-gray-500 text-xs mb-1"><Icon className="w-3.5 h-3.5" /> {label}</div>
              <div className="text-white text-2xl font-semibold">{value}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="flex-1 flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-lg px-3">
            <Search className="w-4 h-4 text-gray-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects..."
              className="flex-1 bg-transparent text-white text-sm py-2 outline-none placeholder-gray-500"
            />
          </div>
          <div className="flex bg-gray-900 border border-gray-800 rounded-lg p-1">
            {['all', 'published', 'drafts'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 text-sm rounded-md capitalize transition ${filter === f ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => <div key={i} className="h-64 bg-gray-900 rounded-2xl animate-pulse" />)}
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-gray-800 rounded-2xl">
            <p className="text-gray-400">{projects.length ? 'No projects match your search.' : 'No projects yet. Create your first one!'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((project) => (
              <div
                key={project._id}
                className="group bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden hover:border-blue-500 transition"
              >
                <button
                  type="button"
                  onClick={() => openProject(project)}
                  className="block w-full h-44 bg-white overflow-hidden relative"
                  aria-label={`Open ${project.title}`}
                >
                  <iframe
                    srcDoc={project.code}
                    sandbox="allow-scripts"
                    loading="lazy"
                    tabIndex={-1}
                    className="w-[400%] h-[400%] scale-[0.25] origin-top-left pointer-events-none"
                    title={project.title}
                  />
                  <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 transition bg-white text-gray-900 text-sm font-medium px-4 py-2 rounded-lg">
                      Open in editor
                    </span>
                  </span>
                </button>

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-white font-medium truncate">{project.title}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full flex-shrink-0 ${
                      project.isPublished ? 'bg-green-500/15 text-green-400' : 'bg-gray-800 text-gray-400'
                    }`}>
                      {project.isPublished ? `Live · ${project.views || 0} views` : 'Draft'}
                    </span>
                  </div>
                  <p className="text-gray-500 text-xs line-clamp-2 mb-3 min-h-[2rem]">{project.description || project.prompt}</p>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-xs">Edited {timeAgo(project.updatedAt || project.createdAt)}</span>
                    <div className="flex items-center gap-3 text-gray-400">
                      {project.isPublished && (
                        <>
                          <a href={`/s/${project._id}`} target="_blank" rel="noreferrer" title="Open live site" className="hover:text-white">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button type="button" onClick={() => copyLink(project._id)} title="Copy share link" className="hover:text-white">
                            <Link2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button type="button" onClick={() => togglePublish(project)} title={project.isPublished ? 'Unpublish' : 'Publish'}
                        className={project.isPublished ? 'text-green-400 hover:text-white' : 'hover:text-white'}>
                        <Globe className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleDuplicate(project._id)} title="Duplicate" className="hover:text-white">
                        <Copy className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(project._id)} title="Delete" className="hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
      <div className="mt-auto"><Footer /></div>
    </div>
  )
}

export default ProjectsPage
