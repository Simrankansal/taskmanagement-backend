const mongoose = require("mongoose");

const taskAssignmentHistorySchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    changeType: {
      type: String,
      enum: ["assignee", "collaborators"],
      required: true,
    },
    previousAssignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    newAssignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    previousCollaborators: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    newCollaborators: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    reason: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

taskAssignmentHistorySchema.index({ task: 1, createdAt: -1 });

module.exports = mongoose.model(
  "TaskAssignmentHistory",
  taskAssignmentHistorySchema
);
