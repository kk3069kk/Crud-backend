import { Router } from 'express';
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  getStats,
  validateId,
} from '../controllers/taskController.js';

const router = Router();

router.get('/stats', getStats);
router.route('/').get(getTasks).post(createTask);
router.route('/:id').all(validateId).get(getTask).put(updateTask).delete(deleteTask);

export default router;
