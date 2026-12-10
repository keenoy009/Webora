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
  duplicateProject,
  listVersions,
  getVersion,
  restoreVersion
} = require('../controllers/projectController')

router.post('/', protect, createProject)
router.get('/', protect, getUserProjects)
router.get('/:id', optionalAuth, getProjectById)
router.put('/:id', protect, updateProject)
router.delete('/:id', protect, deleteProject)
router.put('/:id/publish', protect, publishProject)
router.put('/:id/unpublish', protect, unpublishProject)
router.post('/:id/duplicate', protect, duplicateProject)
router.get('/:id/versions', protect, listVersions)
router.get('/:id/versions/:versionId', protect, getVersion)
router.post('/:id/versions/:versionId/restore', protect, restoreVersion)

module.exports = router
