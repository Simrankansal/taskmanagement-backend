/** Task CRUD, comments, attachments, watchers, dependencies, workflow history. */
const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const loadUser = require("../middleware/loadUserMiddleware");
const upload = require("../middleware/uploadMiddleware");
const {
  createTask,
  updateTask,
  updateTaskStatus,
  assignTask,
  updateCollaborators,
  addTaskDependency,
  removeTaskDependency,
  getTaskDependencies,
  getAssignmentHistory,
  getStatusHistory,
  addComment,
  getTaskActivity,
  uploadAttachment,
  listAttachments,
  addWatcher,
  listWatchers,
  removeWatcher,
} = require("../controllers/taskController");

const router = express.Router();
router.use(authMiddleware, loadUser);

router.post("/", createTask);
router.patch("/:id", updateTask);
router.patch("/:id/status", updateTaskStatus);
router.patch("/:id/assign", assignTask);
router.patch("/:id/collaborators", updateCollaborators);
router.get("/:id/dependencies", getTaskDependencies);
router.post("/:id/dependencies", addTaskDependency);
router.delete("/:id/dependencies/:dependencyId", removeTaskDependency);
router.get("/:id/assignment-history", getAssignmentHistory);
router.get("/:id/status-history", getStatusHistory);
router.post("/:id/comments", addComment);
router.get("/:id/activity", getTaskActivity);
router.post("/:id/attachments", upload.single("file"), uploadAttachment);
router.get("/:id/attachments", listAttachments);
router.post("/:id/watchers", addWatcher);
router.get("/:id/watchers", listWatchers);
router.delete("/:id/watchers/:userId", removeWatcher);

module.exports = router;
