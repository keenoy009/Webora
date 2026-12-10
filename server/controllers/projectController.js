const mongoose = require('mongoose')
const Project = require('../models/Project')

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id)

const createProject = async (req, res) => {
  const { title, prompt, code } = req.body

  if (!title || !prompt || !code) {
    return res.status(400).json({ message: 'Title, prompt and code are required' })
  }

  try {
    const project = await Project.create({
      user: req.userId,
      title,
      prompt,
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
      .sort({ createdAt: -1 })
      .lean()
    res.json(projects)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error fetching projects' })
  }
}

const getProjectById = async (req, res) => {
  const { id } = req.params
  if (!isValidId(id)) {
    return res.status(404).json({ message: 'Project not found' })
  }

  try {
    const project = await Project.findById(id).lean()
    if (!project) {
      return res.status(404).json({ message: 'Project not found' })
    }
    res.json(project)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error fetching project' })
  }
}

// Only the owner may modify a project.
const updateOwnedProject = async (req, res, update, errorMessage) => {
  const { id } = req.params
  if (!isValidId(id)) {
    return res.status(404).json({ message: 'Project not found' })
  }

  try {
    const project = await Project.findOneAndUpdate(
      { _id: id, user: req.userId },
      update,
      { returnDocument: 'after', runValidators: true }
    )
    if (!project) {
      return res.status(404).json({ message: 'Project not found' })
    }
    res.json(project)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: errorMessage })
  }
}

const updateProject = (req, res) => {
  const { code, prompt, title } = req.body
  const update = {}
  if (code !== undefined) update.code = code
  if (prompt !== undefined) update.prompt = prompt
  if (title !== undefined) update.title = title
  return updateOwnedProject(req, res, update, 'Error updating project')
}

const publishProject = (req, res) =>
  updateOwnedProject(req, res, { isPublished: true }, 'Error publishing project')

const deleteProject = async (req, res) => {
  const { id } = req.params
  if (!isValidId(id)) {
    return res.status(404).json({ message: 'Project not found' })
  }

  try {
    const result = await Project.findOneAndDelete({ _id: id, user: req.userId })
    if (!result) {
      return res.status(404).json({ message: 'Project not found' })
    }
    res.json({ message: 'Project deleted successfully' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error deleting project' })
  }
}

const getPublishedProjects = async (req, res) => {
  try {
    const projects = await Project.find({ isPublished: true })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(60)
      .lean()
    res.json(projects)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error fetching published projects' })
  }
}

module.exports = {
  createProject,
  getUserProjects,
  getProjectById,
  updateProject,
  deleteProject,
  publishProject,
  getPublishedProjects
}
