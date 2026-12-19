/** Project with dates, owner reference, and archive flag. */
const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    startDate: { type: Date },
    endDate: { type: Date },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    archived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
    workflowRules: {
      transitions: [
        {
          from: { type: String, trim: true },
          to: { type: String, trim: true },
          allowedProjectRoles: [{ type: String, trim: true }],
          requiresTaskParticipant: { type: Boolean, default: false },
          requiresRejectionReason: { type: Boolean, default: false },
          requiresReopenAuthorization: { type: Boolean, default: false },
        },
      ],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", projectSchema);
