import mongoose from 'mongoose';
import Task, { STATUSES, PRIORITIES } from '../models/Task.js';

const ALLOWED_FIELDS = ['title', 'description', 'status', 'priority', 'dueDate'];

function pickAllowed(body = {}) {
  const data = {};
  for (const key of ALLOWED_FIELDS) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (data.dueDate === '') data.dueDate = null;
  return data;
}

function notFound(res) {
  return res.status(404).json({ message: 'Task not found' });
}

// GET /api/tasks?status=&priority=&search=&sort=
export async function getTasks(req, res, next) {
  try {
    const { status, priority, search, sort = '-createdAt' } = req.query;
    const filter = {};

    if (status && STATUSES.includes(status)) filter.status = status;
    if (priority && PRIORITIES.includes(priority)) filter.priority = priority;
    if (search) {
      const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
      ];
    }

    const allowedSorts = ['createdAt', '-createdAt', 'dueDate', '-dueDate', 'title', '-title'];
    const sortBy = allowedSorts.includes(sort) ? sort : '-createdAt';

    const tasks = await Task.find(filter).sort(sortBy);
    res.json(tasks);
  } catch (err) {
    next(err);
  }
}

// GET /api/tasks/:id
export async function getTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return notFound(res);
    res.json(task);
  } catch (err) {
    next(err);
  }
}

// POST /api/tasks
export async function createTask(req, res, next) {
  try {
    const task = await Task.create(pickAllowed(req.body));
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
}

// PUT /api/tasks/:id
export async function updateTask(req, res, next) {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, pickAllowed(req.body), {
      new: true,
      runValidators: true,
    });
    if (!task) return notFound(res);
    res.json(task);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/tasks/:id
export async function deleteTask(req, res, next) {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return notFound(res);
    res.json({ message: 'Task deleted', id: task._id });
  } catch (err) {
    next(err);
  }
}

// GET /api/tasks/stats
export async function getStats(req, res, next) {
  try {
    const rows = await Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    const stats = { total: 0, todo: 0, 'in-progress': 0, done: 0 };
    for (const row of rows) {
      stats[row._id] = row.count;
      stats.total += row.count;
    }
    res.json(stats);
  } catch (err) {
    next(err);
  }
}

export function validateId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid task id' });
  }
  next();
}
