const mongoose = require("mongoose");

const taskDependencySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    dependsOn: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

taskDependencySchema.index({ task: 1, dependsOn: 1 }, { unique: true });
taskDependencySchema.index({ project: 1, dependsOn: 1 });

module.exports = mongoose.model("TaskDependency", taskDependencySchema);
