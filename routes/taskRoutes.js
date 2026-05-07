const express = require('express');
const router = express.Router();

const {
  createTask,
  getTasks,
  getOverdueTasks,
  completeTask,
  updateTask,
  deleteTask
} = require('../controllers/taskController');

const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createTaskSchema, updateTaskSchema } = require('../validators/schemas');

router.post('/', protect, validate(createTaskSchema), createTask);
router.get('/', protect, getTasks);
router.get('/overdue', protect, getOverdueTasks);
router.patch('/:id/complete', protect, completeTask);
router.put('/:id', protect, validate(updateTaskSchema), updateTask);
router.delete('/:id', protect, deleteTask);

module.exports = router;