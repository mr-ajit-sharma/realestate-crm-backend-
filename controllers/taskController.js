const Task = require('../models/Task');
const asyncHandler = require('express-async-handler');

// @desc    Create new Task
const createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({
    ...req.body,
    assignedTo: req.user.id
  });

  const populatedTask = await Task.findById(task._id)
    .populate('assignedTo', 'name email')
    .populate('contact', 'name phone')
    .populate('lead', 'stage')
    .populate('deal', 'amount status');

  res.status(201).json({
    success: true,
    message: "Task created successfully",
    data: populatedTask
  });
});

// @desc    Get all tasks for logged-in user (with filters)
const getTasks = asyncHandler(async (req, res) => {
  const { completed, priority, taskType, dueToday, page = 1, limit = 20 } = req.query;

  let query = { assignedTo: req.user.id };

  if (completed !== undefined) {
    query.completed = completed === 'true';
  }
  if (priority) query.priority = priority;
  if (taskType) query.taskType = taskType;

  // Due today filter
  if (dueToday === 'true') {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    query.dueDate = { $gte: todayStart, $lte: todayEnd };
  }

  const tasks = await Task.find(query)
    .populate('contact', 'name phone')
    .populate('lead', 'stage')
    .populate('deal', 'amount status')
    .limit(Number(limit))
    .skip((Number(page) - 1) * Number(limit))
    .sort({ dueDate: 1, priority: -1 });

  const total = await Task.countDocuments(query);

  res.json({
    success: true,
    total,
    totalPages: Math.ceil(total / limit),
    currentPage: Number(page),
    data: tasks
  });
});

// @desc    Get Overdue Tasks
const getOverdueTasks = asyncHandler(async (req, res) => {
  const now = new Date();

  const overdue = await Task.find({
    assignedTo: req.user.id,
    completed: false,
    dueDate: { $lt: now }
  })
    .populate('contact', 'name phone')
    .sort({ dueDate: 1 });

  res.json({ success: true, count: overdue.length, data: overdue });
});

// @desc    Mark Task as Complete
const completeTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found' });
  }

  if (task.assignedTo.toString() !== req.user.id && req.user.role !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  task.completed = true;
  task.completedAt = new Date();
  task.notes = req.body.notes ? `${task.notes || ''}\nCompleted: ${req.body.notes}` : task.notes;

  await task.save();

  res.json({
    success: true,
    message: "Task marked as completed",
    data: task
  });
});

// @desc    Update Task
const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found' });
  }

  if (task.assignedTo.toString() !== req.user.id && req.user.role !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  const updatedTask = await Task.findByIdAndUpdate(
    req.params.id,
    { ...req.body },
    { new: true, runValidators: true }
  ).populate('contact', 'name phone');

  res.json({
    success: true,
    message: "Task updated successfully",
    data: updatedTask
  });
});

// @desc    Delete Task
const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found' });
  }

  if (task.assignedTo.toString() !== req.user.id && req.user.role !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  await task.deleteOne();

  res.json({ success: true, message: "Task deleted successfully" });
});

module.exports = {
  createTask,
  getTasks,
  getOverdueTasks,
  completeTask,
  updateTask,
  deleteTask
};