import { Router } from 'express';
import {
  addProjectMember,
  bootstrapSampleWorkspace,
  createProject,
  deleteProject,
  listProjects,
  removeProjectMember,
  updateProject,
} from '../controllers/projectController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listProjects);
router.post('/', createProject);
router.post('/bootstrap-sample', bootstrapSampleWorkspace);
router.patch('/:id', updateProject);
router.delete('/:id', deleteProject);
router.post('/:id/members', addProjectMember);
router.delete('/:id/members/:memberId', removeProjectMember);

export default router;
