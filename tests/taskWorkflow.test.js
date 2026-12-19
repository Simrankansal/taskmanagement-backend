const {
  validateStatusTransition,
  sanitizeWorkflowRules,
  normalizeTaskStatus,
  DEFAULT_WORKFLOW_TRANSITIONS,
} = require("../utils/taskWorkflow");

describe("Task workflow helpers", () => {
  const task = {
    assignee: "user1",
    collaborators: ["user2"],
  };

  test("normalizes legacy todo status to pending", () => {
    expect(normalizeTaskStatus("todo")).toBe("pending");
  });

  test("allows configured transition for assignee", () => {
    const result = validateStatusTransition({
      task,
      fromStatus: "pending",
      toStatus: "in_progress",
      projectRole: "member",
      appRole: "member",
      userId: "user1",
      workflowRules: DEFAULT_WORKFLOW_TRANSITIONS,
    });

    expect(result.ok).toBe(true);
  });

  test("blocks invalid transition", () => {
    const result = validateStatusTransition({
      task,
      fromStatus: "pending",
      toStatus: "completed",
      projectRole: "owner",
      appRole: "member",
      userId: "owner1",
      workflowRules: DEFAULT_WORKFLOW_TRANSITIONS,
    });

    expect(result.ok).toBe(false);
  });

  test("requires rejection reason when sent back from review", () => {
    const missingReason = validateStatusTransition({
      task,
      fromStatus: "in_review",
      toStatus: "in_progress",
      projectRole: "owner",
      appRole: "member",
      userId: "owner1",
      workflowRules: DEFAULT_WORKFLOW_TRANSITIONS,
    });

    expect(missingReason.ok).toBe(false);

    const withReason = validateStatusTransition({
      task,
      fromStatus: "in_review",
      toStatus: "in_progress",
      projectRole: "owner",
      appRole: "member",
      userId: "owner1",
      reason: "Needs more detail",
      workflowRules: DEFAULT_WORKFLOW_TRANSITIONS,
    });

    expect(withReason.ok).toBe(true);
  });

  test("only owners can reopen completed tasks", () => {
    const memberAttempt = validateStatusTransition({
      task,
      fromStatus: "completed",
      toStatus: "reopened",
      projectRole: "member",
      appRole: "member",
      userId: "user1",
      workflowRules: DEFAULT_WORKFLOW_TRANSITIONS,
    });

    expect(memberAttempt.ok).toBe(false);

    const ownerAttempt = validateStatusTransition({
      task,
      fromStatus: "completed",
      toStatus: "reopened",
      projectRole: "owner",
      appRole: "member",
      userId: "owner1",
      workflowRules: DEFAULT_WORKFLOW_TRANSITIONS,
    });

    expect(ownerAttempt.ok).toBe(true);
  });

  test("sanitizes custom workflow rules", () => {
    const sanitized = sanitizeWorkflowRules([
      {
        from: "todo",
        to: "in_progress",
        allowedProjectRoles: ["owner", "member"],
      },
    ]);

    expect(sanitized.ok).toBe(true);
    expect(sanitized.transitions[0].from).toBe("pending");
  });
});
