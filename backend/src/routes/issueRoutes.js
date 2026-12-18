import { Router } from 'express';
import {
  addIssueComment,
  createIssue,
  deleteIssue,
  deleteIssueComment,
  getIssueAnalytics,
  getIssueById,
  listIssues,
  updateIssue,
} from '../controllers/issueController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/analytics', getIssueAnalytics);
router.get('/', listIssues);
router.post('/', createIssue);
router.get('/:id', getIssueById);
router.patch('/:id', updateIssue);
router.delete('/:id', deleteIssue);
router.post('/:id/comments', addIssueComment);
router.delete('/:id/comments/:commentId', deleteIssueComment);

export default router;
