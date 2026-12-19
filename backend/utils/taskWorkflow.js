const Project = require("../models/Project");

const LEGACY_STATUS_ALIASES = {
  todo: "pending",
};

const TASK_STATUSES = [
  "pending",
  "todo",
  "in_progress",
  "in_review",
  "blocked",
  "completed",
  "reopened",
  "cancelled",
];

const CANONICAL_STATUSES = [
  "pending",
  "in_progress",
  "in_review",
  "blocked",
  "completed",
  "reopened",
  "cancelled",
];

const DEFAULT_WORKFLOW_TRANSITIONS = [
  {
    from: "pending",
    to: "in_progress",
    allowedProjectRoles: ["owner", "member"],
    requiresTaskParticipant: true,
  },
  {
    from: "pending",
    to: "cancelled",
    allowedProjectRoles: ["owner"],
    requiresTaskParticipant: false,
  },
  {
    from: "in_progress",
    to: "in_review",
    allowedProjectRoles: ["owner", "member"],
    requiresTaskParticipant: true,
  },
  {
    from: "in_progress",
    to: "blocked",
    allowedProjectRoles: ["owner", "member"],
    requiresTaskParticipant: true,
  },
  {
    from: "in_progress",
    to: "cancelled",
    allowedProjectRoles: ["owner"],
    requiresTaskParticipant: false,
  },
  {
    from: "in_review",
    to: "completed",
    allowedProjectRoles: ["owner", "member"],
    requiresTaskParticipant: false,
  },
  {
    from: "in_review",
    to: "in_progress",
    allowedProjectRoles: ["owner", "member"],
    requiresTaskParticipant: false,
    requiresRejectionReason: true,
  },
  {
    from: "in_review",
    to: "cancelled",
    allowedProjectRoles: ["owner"],
    requiresTaskParticipant: false,
  },
  {
    from: "blocked",
    to: "in_progress",
    allowedProjectRoles: ["owner", "member"],
    requiresTaskParticipant: true,
  },
  {
    from: "blocked",
    to: "cancelled",
    allowedProjectRoles: ["owner"],
    requiresTaskParticipant: false,
  },
  {
    from: "completed",
    to: "reopened",
    allowedProjectRoles: ["owner"],
    requiresTaskParticipant: false,
    requiresReopenAuthorization: true,
  },
  {
    from: "reopened",
    to: "in_progress",
    allowedProjectRoles: ["owner", "member"],
    requiresTaskParticipant: true,
  },
  {
    from: "reopened",
    to: "cancelled",
    allowedProjectRoles: ["owner"],
    requiresTaskParticipant: false,
  },
  {
    from: "cancelled",
    to: "reopened",
    allowedProjectRoles: ["owner"],
    requiresTaskParticipant: false,
    requiresReopenAuthorization: true,
  },
];

const normalizeTaskStatus = (status) => {
  if (!status) {
    return "pending";
  }
  const value = String(status).trim();
  return LEGACY_STATUS_ALIASES[value] || value;
};

const isValidTaskStatus = (status) => {
  const normalized = normalizeTaskStatus(status);
  return CANONICAL_STATUSES.includes(normalized);
};

const isTaskParticipant = (task, userId) => {
  if (!userId || !task) {
    return false;
  }
  const uid = String(userId);
  if (task.assignee && String(task.assignee._id || task.assignee) === uid) {
    return true;
  }
  const collaborators = task.collaborators || [];
  return collaborators.some(
    (collaborator) => String(collaborator._id || collaborator) === uid
  );
};

const getProjectWorkflowRules = async (projectId) => {
  const project = await Project.findById(projectId).select("workflowRules");
  const custom = project?.workflowRules?.transitions;
  if (Array.isArray(custom) && custom.length > 0) {
    return custom.map((rule) => ({
      ...rule,
      from: normalizeTaskStatus(rule.from),
      to: normalizeTaskStatus(rule.to),
    }));
  }
  return DEFAULT_WORKFLOW_TRANSITIONS;
};

const findTransitionRule = (rules, fromStatus, toStatus) =>
  rules.find(
    (rule) =>
      normalizeTaskStatus(rule.from) === fromStatus &&
      normalizeTaskStatus(rule.to) === toStatus
  );

const validateStatusTransition = ({
  task,
  fromStatus,
  toStatus,
  projectRole,
  appRole,
  userId,
  reason,
  workflowRules,
}) => {
  const from = normalizeTaskStatus(fromStatus);
  const to = normalizeTaskStatus(toStatus);
  const isAppAdmin = appRole === "admin";

  if (!CANONICAL_STATUSES.includes(to)) {
    return {
      ok: false,
      message: `Status must be one of: ${CANONICAL_STATUSES.join(", ")}`,
    };
  }

  if (from === to) {
    return { ok: true, from, to };
  }

  const rule = findTransitionRule(workflowRules, from, to);

  if (!rule) {
    return {
      ok: false,
      message: `Transition from "${from}" to "${to}" is not allowed`,
    };
  }

  if (!isAppAdmin && !rule.allowedProjectRoles.includes(projectRole)) {
    return {
      ok: false,
      message: "Your project role cannot perform this status transition",
    };
  }

  if (
    rule.requiresTaskParticipant &&
    !isAppAdmin &&
    projectRole !== "owner" &&
    !isTaskParticipant(task, userId)
  ) {
    return {
      ok: false,
      message: "Only the assignee or collaborators can perform this transition",
    };
  }

  if (rule.requiresReopenAuthorization && !isAppAdmin && projectRole !== "owner") {
    return {
      ok: false,
      message: "Only project owners can reopen tasks",
    };
  }

  if (rule.requiresRejectionReason) {
    const trimmed = String(reason || "").trim();
    if (!trimmed) {
      return {
        ok: false,
        message: "A rejection reason is required for this transition",
      };
    }
  }

  return { ok: true, from, to, rule };
};

const sanitizeWorkflowRules = (transitions) => {
  if (!Array.isArray(transitions)) {
    return { ok: false, message: "transitions must be an array" };
  }

  const sanitized = [];

  for (const entry of transitions) {
    const from = normalizeTaskStatus(entry?.from);
    const to = normalizeTaskStatus(entry?.to);

    if (!CANONICAL_STATUSES.includes(from) || !CANONICAL_STATUSES.includes(to)) {
      return {
        ok: false,
        message: `Invalid status in workflow rule: ${entry?.from} -> ${entry?.to}`,
      };
    }

    const allowedProjectRoles = Array.isArray(entry?.allowedProjectRoles)
      ? entry.allowedProjectRoles.filter((role) =>
          ["owner", "member"].includes(role)
        )
      : ["owner"];

    if (allowedProjectRoles.length === 0) {
      return {
        ok: false,
        message: "Each workflow rule needs at least one allowed project role",
      };
    }

    sanitized.push({
      from,
      to,
      allowedProjectRoles,
      requiresTaskParticipant: Boolean(entry?.requiresTaskParticipant),
      requiresRejectionReason: Boolean(entry?.requiresRejectionReason),
      requiresReopenAuthorization: Boolean(entry?.requiresReopenAuthorization),
    });
  }

  return { ok: true, transitions: sanitized };
};

module.exports = {
  TASK_STATUSES,
  CANONICAL_STATUSES,
  DEFAULT_WORKFLOW_TRANSITIONS,
  normalizeTaskStatus,
  isValidTaskStatus,
  isTaskParticipant,
  getProjectWorkflowRules,
  validateStatusTransition,
  sanitizeWorkflowRules,
};
