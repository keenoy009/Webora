const mongoose = require('mongoose')
const Project = require('../models/Project')

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id)
const notFound = (res) => res.status(404).json({ message: 'Project not found' })

// Lists don't need the full HTML of every site twice over; keep fields lean.
const LIST_FIELDS = 'title prompt description code isPublished views createdAt updatedAt user'

const createProject = async (req, res) => {
  const { title, prompt, description, code } = req.body

  if (!title || !code) {
    return res.status(400).json({ message: 'Title and code are required' })
  }

  try {
    const project = await Project.create({
      user: req.userId,
      title: String(title).slice(0, 80),
      prompt: prompt || description || title,
      description: description || '',
      code
    })
    res.status(201).json(project)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error creating project' })
  }
}

const getUserProjects = async (req, res) => {
  try {
    const projects = await Project.find({ user: req.userId })
      .select(LIST_FIELDS)
      .sort({ updatedAt: -1 })
      .lean()
    res.json(projects)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error fetching projects' })
  }
}

// Owners can read their own projects; anyone can read published ones.
const getProjectById = async (req, res) => {
  const { id } = req.params
  if (!isValidId(id)) return notFound(res)

  try {
    const project = await Project.findById(id).populate('user', 'name').lean()
    const isOwner = project && req.userId && String(project.user?._id) === String(req.userId)
    if (!project || (!project.isPublished && !isOwner)) return notFound(res)
    res.json({ ...project, isOwner: Boolean(isOwner) })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error fetching project' })
  }
}

// Only the owner may modify a project.
const updateOwnedProject = async (req, res, update, errorMessage) => {
  const { id } = req.params
  if (!isValidId(id)) return notFound(res)

  try {
    const project = await Project.findOneAndUpdate(
      { _id: id, user: req.userId },
      update,
      { returnDocument: 'after', runValidators: true }
    )
    if (!project) return notFound(res)
    res.json(project)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: errorMessage })
  }
}

const updateProject = (req, res) => {
  const { code, prompt, title, description } = req.body
  const update = {}
  if (code !== undefined) update.code = code
  if (prompt) update.prompt = prompt
  if (title) update.title = String(title).slice(0, 80)
  if (description !== undefined) update.description = description
  return updateOwnedProject(req, res, update, 'Error updating project')
}

const publishProject = (req, res) =>
  updateOwnedProject(req, res, { isPublished: true }, 'Error publishing project')

const unpublishProject = (req, res) =>
  updateOwnedProject(req, res, { isPublished: false }, 'Error unpublishing project')

const duplicateProject = async (req, res) => {
  const { id } = req.params
  if (!isValidId(id)) return notFound(res)

  try {
    // You can duplicate your own projects or remix any published one.
    const source = await Project.findOne({
      _id: id,
      $or: [{ user: req.userId }, { isPublished: true }]
    }).lean()
    if (!source) return notFound(res)

    const copy = await Project.create({
      user: req.userId,
      title: `${source.title} (Copy)`.slice(0, 80),
      prompt: source.prompt,
      description: source.description,
      code: source.code
    })
    res.status(201).json(copy)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error duplicating project' })
  }
}

const deleteProject = async (req, res) => {
  const { id } = req.params
  if (!isValidId(id)) return notFound(res)

  try {
    const result = await Project.findOneAndDelete({ _id: id, user: req.userId })
    if (!result) return notFound(res)
    res.json({ message: 'Project deleted successfully' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error deleting project' })
  }
}

const getPublishedProjects = async (req, res) => {
  const search = String(req.query.q || '').trim().slice(0, 60)
  const sort = req.query.sort === 'popular' ? { views: -1, createdAt: -1 } : { createdAt: -1 }
  const filter = { isPublished: true }
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ title: pattern }, { description: pattern }, { prompt: pattern }]
  }

  try {
    const projects = await Project.find(filter)
      .select(LIST_FIELDS)
      .populate('user', 'name')
      .sort(sort)
      .limit(60)
      .lean()
    res.json(projects)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error fetching published projects' })
  }
}

// Serves a published site as a real web page at /s/:id.
// The CSP sandbox gives it an opaque origin, so it can't touch Webora's storage.
const servePublishedSite = async (req, res) => {
  const { id } = req.params
  if (!isValidId(id)) return res.status(404).send('Site not found')

  try {
    const project = await Project.findOneAndUpdate(
      { _id: id, isPublished: true },
      { $inc: { views: 1 } },
      { projection: { code: 1 } }
    ).lean()
    if (!project) return res.status(404).send('Site not found')

    res.setHeader('Content-Security-Policy', 'sandbox allow-scripts allow-forms allow-popups allow-modals allow-popups-to-escape-sandbox')
    res.setHeader('Cache-Control', 'public, max-age=60')
    res.type('html').send(project.code)
  } catch (error) {
    console.error(error)
    res.status(500).send('Something went wrong')
  }
}

module.exports = {
  createProject,
  getUserProjects,
  getProjectById,
  updateProject,
  deleteProject,
  publishProject,
  unpublishProject,
  duplicateProject,
  getPublishedProjects,
  servePublishedSite
}
