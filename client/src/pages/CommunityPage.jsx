import { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useNavigate } from 'react-router-dom'
import { Search, ExternalLink, Shuffle, Eye } from 'lucide-react'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

function CommunityPage() {
  const navigate = useNavigate()
  const { token } = useAuth()
  const toast = useToast()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('recent')

  // Debounced server-side search.
  useEffect(() => {
    const timer = setTimeout(() => {
      api.get('/community', { params: { q: query || undefined, sort } })
        .then((response) => setProjects(response.data))
        .catch(() => toast.error('Could not load community projects'))
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(timer)
  }, [query, sort, toast])

  const handleRemix = async (project) => {
    if (!token) {
      toast.info('Sign in to remix projects.')
      navigate('/auth', { state: { from: '/community' } })
      return
    }
    try {
      const { data } = await api.post(`/projects/${project._id}/duplicate`)
      toast.success('Remixed into your projects')
      navigate('/editor', {
        state: { projectId: data._id, title: data.title, description: data.description, code: data.code }
      })
    } catch {
      toast.error('Could not remix this project')
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-10 w-full">

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Community</h1>
          <p className="text-gray-500 text-sm">Websites built and published by Webora users. Open them live or remix one as your starting point.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="flex-1 flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-lg px-3">
            <Search className="w-4 h-4 text-gray-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search websites..."
              className="flex-1 bg-transparent text-white text-sm py-2 outline-none placeholder-gray-500"
            />
          </div>
          <div className="flex bg-gray-900 border border-gray-800 rounded-lg p-1">
            {[['recent', 'Newest'], ['popular', 'Most viewed']].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSort(id)}
                className={`px-3 py-1 text-sm rounded-md transition ${sort === id ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => <div key={i} className="h-64 bg-gray-900 rounded-2xl animate-pulse" />)}
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-gray-800 rounded-2xl">
            <p className="text-gray-400">{query ? 'No websites match your search.' : 'No published projects yet. Be the first!'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div
                key={project._id}
                className="group bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden hover:border-blue-500 transition"
              >
                <a href={`/s/${project._id}`} target="_blank" rel="noreferrer" className="block h-44 bg-white overflow-hidden relative">
                  <iframe
                    srcDoc={project.code}
                    sandbox="allow-scripts"
                    loading="lazy"
                    tabIndex={-1}
                    className="w-[400%] h-[400%] scale-[0.25] origin-top-left pointer-events-none"
                    title={project.title}
                  />
                </a>

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-white font-medium text-sm truncate">{project.title}</h3>
                    <span className="flex items-center gap-1 text-xs text-gray-500 flex-shrink-0">
                      <Eye className="w-3 h-3" /> {project.views || 0}
                    </span>
                  </div>
                  <p className="text-gray-500 text-xs line-clamp-2 mb-3 min-h-[2rem]">{project.description || project.prompt}</p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {project.user?.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <span className="text-gray-400 text-xs truncate">{project.user?.name || 'User'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`/s/${project._id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-xs text-gray-300 hover:text-white bg-gray-800 px-2.5 py-1 rounded-md"
                      >
                        <ExternalLink className="w-3 h-3" /> View
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemix(project)}
                        className="flex items-center gap-1 text-xs text-white bg-blue-600 hover:bg-blue-700 px-2.5 py-1 rounded-md"
                      >
                        <Shuffle className="w-3 h-3" /> Remix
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

export default CommunityPage
