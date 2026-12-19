const ProjectMember = require("../models/ProjectMember");
const User = require("../models/User");

const validateProjectUsers = async (projectId, userIds) => {
  const uniqueIds = [...new Set((userIds || []).filter(Boolean).map(String))];

  if (uniqueIds.length === 0) {
    return { ok: true, users: [] };
  }

  const members = await ProjectMember.find({
    project: projectId,
    user: { $in: uniqueIds },
  }).select("user");

  const memberIds = new Set(members.map((member) => String(member.user)));

  for (const userId of uniqueIds) {
    if (!memberIds.has(userId)) {
      return {
        ok: false,
        message: "All assigned users must be members of this project",
      };
    }
  }

  const users = await User.find({ _id: { $in: uniqueIds } }).select(
    "name email isActive"
  );

  if (users.length !== uniqueIds.length) {
    return { ok: false, message: "One or more assigned users were not found" };
  }

  const inactive = users.filter((user) => user.isActive === false);
  if (inactive.length > 0) {
    return {
      ok: false,
      message: "All assigned users must be active",
      inactiveUsers: inactive.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
      })),
    };
  }

  return { ok: true, users };
};

module.exports = {
  validateProjectUsers,
};
