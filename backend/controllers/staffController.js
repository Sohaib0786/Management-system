const User = require('../models/User');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toKey } = require('../utils/dates');
const { getOverview } = require('../services/staffService');
const { notify } = require('../services/notificationService');

const findStaff = async (id) => {
  const staff = await User.findOne({ _id: id, role: 'staff' });
  if (!staff) throw new ApiError(404, 'Staff member not found');
  return staff;
};

const findActiveStaff = async (id, excludeId) => {
  const target = await User.findOne({ _id: id, role: 'staff', isActive: true });
  if (!target || (excludeId && String(target._id) === String(excludeId))) {
    throw new ApiError(400, 'Choose another active staff member to take over the tasks');
  }
  return target;
};

const moveTasks = async (filter, target, manager) => {
  const tasks = await Task.find(filter).select('title');
  if (!tasks.length) return 0;
  await Task.updateMany({ _id: { $in: tasks.map((t) => t._id) } }, { assignedTo: target._id });
  await notify(target._id, {
    type: 'task_reassigned',
    message: `${manager.name} reassigned ${tasks.length} open task${tasks.length > 1 ? 's' : ''} to you`,
    requiresAck: true,
  });
  return tasks.length;
};

exports.list = asyncHandler(async (req, res) => {
  res.json({ staff: await getOverview(toKey()) });
});

exports.create = asyncHandler(async (req, res) => {
  const user = await User.create({ ...req.body, role: 'staff' });
  res.status(201).json({ staff: { _id: user._id, name: user.name, email: user.email, isActive: user.isActive } });
});

exports.update = asyncHandler(async (req, res) => {
  const staff = await findStaff(req.params.id);
  Object.assign(staff, req.body);
  await staff.save();
  res.json({ staff: { _id: staff._id, name: staff.name, email: staff.email, isActive: staff.isActive } });
});

// Deactivating a login never strands work: open tasks must be handed to an active teammate.
exports.setStatus = asyncHandler(async (req, res) => {
  const { isActive, reassignTo } = req.body;
  const staff = await findStaff(req.params.id);
  let moved = 0;

  if (!isActive && staff.isActive) {
    const openFilter = { assignedTo: staff._id, status: { $ne: 'Done' } };
    const openCount = await Task.countDocuments(openFilter);
    if (openCount > 0) {
      if (!reassignTo) throw new ApiError(400, `Reassign ${openCount} open task${openCount > 1 ? 's' : ''} before deactivating`);
      const target = await findActiveStaff(reassignTo, staff._id);
      moved = await moveTasks(openFilter, target, req.user);
    }
  }

  staff.isActive = isActive;
  staff.deactivatedAt = isActive ? undefined : new Date();
  await staff.save();
  res.json({ staff: { _id: staff._id, isActive: staff.isActive }, reassigned: moved });
});

exports.reassignOpenTasks = asyncHandler(async (req, res) => {
  const { toStaffId, taskIds } = req.body;
  const from = await findStaff(req.params.id);
  const target = await findActiveStaff(toStaffId, from._id);
  const filter = { assignedTo: from._id, status: { $ne: 'Done' }, ...(taskIds ? { _id: { $in: taskIds } } : {}) };
  const moved = await moveTasks(filter, target, req.user);
  res.json({ reassigned: moved });
});
