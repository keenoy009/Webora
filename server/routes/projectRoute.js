const express = require('express')
const router = express.Router()
const protect = require('../middleware/authMiddleware')
const { optionalAuth } = require('../middleware/authMiddleware')
const {
  createProject,
  getUserProjects,
  getProjectById,
  updateProject,
  deleteProject,
  publishProject,
  unpublishProject,
  duplicateProject
} = require('../controllers/projectController')

router.post('/', protect, createProject)
router.get('/', protect, getUserProjects)
router.get('/:id', optionalAuth, getProjectById)
router.put('/:id', protect, updateProject)
router.delete('/:id', protect, deleteProject)
router.put('/:id/publish', protect, publishProject)
router.put('/:id/unpublish', protect, unpublishProject)
router.post('/:id/duplicate', protect, duplicateProject)

module.exports = router
