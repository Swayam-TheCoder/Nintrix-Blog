
import {
  getRepositoryMembers
} from "../services/repository-member.service.js";

export const getMembers = async (req, res) => {
  try {
    const { repositoryId } = req.params;

    const members = await getRepositoryMembers(repositoryId);

    return res.status(200).json({
      success: true,
      count: members.length,
      members
    });

  } catch (error) {
    console.error("Get repository members error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch repository members"
    });
  }
};
