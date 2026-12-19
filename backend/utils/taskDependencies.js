const TaskDependency = require("../models/TaskDependency");
const Task = require("../models/Task");
const { normalizeTaskStatus } = require("./taskWorkflow");

const COMPLETED_STATUSES = new Set(["completed"]);

const isTaskCompleted = (status) =>
  COMPLETED_STATUSES.has(normalizeTaskStatus(status));

/**
 * Adding `task` depends on `dependsOn` would create a cycle if `dependsOn`
 * is reachable from `task` by following dependent tasks (tasks that list
 * the current node as their prerequisite).
 */
const wouldCreateDependencyCycle = async (taskId, dependsOnId, projectId) => {
  if (String(taskId) === String(dependsOnId)) {
    return true;
  }

  const visited = new Set();
  const queue = [String(taskId)];

  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);

    if (current === String(dependsOnId)) {
      return true;
    }

    const dependents = await TaskDependency.find({
      project: projectId,
      dependsOn: current,
    }).select("task");

    for (const edge of dependents) {
      queue.push(String(edge.task));
    }
  }

  return false;
};

const getIncompleteDependencies = async (taskId) => {
  const edges = await TaskDependency.find({ task: taskId }).populate(
    "dependsOn",
    "title status project"
  );

  return edges
    .filter((edge) => edge.dependsOn && !isTaskCompleted(edge.dependsOn.status))
    .map((edge) => ({
      dependencyId: edge._id,
      taskId: edge.dependsOn._id,
      title: edge.dependsOn.title,
      status: normalizeTaskStatus(edge.dependsOn.status),
    }));
};

const listTaskDependencies = async (taskId) => {
  const edges = await TaskDependency.find({ task: taskId })
    .populate("dependsOn", "title status assignee")
    .sort({ createdAt: -1 });

  return edges.map((edge) => ({
    id: edge._id,
    dependsOn: edge.dependsOn,
    createdAt: edge.createdAt,
  }));
};

const listTaskDependents = async (taskId) => {
  const edges = await TaskDependency.find({ dependsOn: taskId })
    .populate("task", "title status assignee")
    .sort({ createdAt: -1 });

  return edges.map((edge) => ({
    id: edge._id,
    task: edge.task,
    createdAt: edge.createdAt,
  }));
};

const validateDependencyTasks = async (taskId, dependsOnId, projectId) => {
  const tasks = await Task.find({ _id: { $in: [taskId, dependsOnId] } }).select(
    "_id project"
  );

  if (tasks.length !== 2) {
    return { ok: false, message: "One or both tasks were not found" };
  }

  const projectIds = new Set(tasks.map((task) => String(task.project)));
  if (projectIds.size !== 1 || !projectIds.has(String(projectId))) {
    return {
      ok: false,
      message: "Both tasks must belong to the same project",
    };
  }

  return { ok: true };
};

module.exports = {
  wouldCreateDependencyCycle,
  getIncompleteDependencies,
  listTaskDependencies,
  listTaskDependents,
  validateDependencyTasks,
  isTaskCompleted,
};
