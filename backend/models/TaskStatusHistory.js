const mongoose = require("mongoose");

const taskStatusHistorySchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    previousStatus: {
      type: String,
      required: true,
    },
    newStatus: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

taskStatusHistorySchema.index({ task: 1, createdAt: -1 });

module.exports = mongoose.model("TaskStatusHistory", taskStatusHistorySchema);
