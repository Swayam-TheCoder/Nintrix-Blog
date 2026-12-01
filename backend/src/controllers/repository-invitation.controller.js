
import {
  createRepositoryInvitation,
  getMyRepositoryInvitations,
  respondToRepositoryInvitation
} from "../services/repository-invitation.service.js";

// Send invitation
export const inviteMember = async (req, res) => {
  try {
    const { repositoryId } = req.params;
    const { invitedUserId, role } = req.body;

    if (!invitedUserId || !role) {
      return res.status(400).json({
        success: false,
        message: "Invited user ID and role are required"
      });
    }

    const invitation = await createRepositoryInvitation({
      repositoryId,
      invitedBy: req.user.id,
      invitedUserId,
      role
    });

    return res.status(201).json({
      success: true,
      message: "Invitation sent successfully",
      invitation
    });

  } catch (error) {
    console.error("Invite member error:", error);

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Accept or reject invitation
export const respondToInvitation = async (req, res) => {
  try {
    const { invitationId } = req.params;
    const { action } = req.body;

    const invitation = await respondToRepositoryInvitation({
      invitationId,
      userId: req.user.id,
      action
    });

    return res.status(200).json({
      success: true,
      message:
        action === "ACCEPTED"
          ? "Invitation accepted successfully"
          : "Invitation rejected successfully",
      invitation
    });

  } catch (error) {
    console.error("Respond invitation error:", error);

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


export const getMyInvitations = async (req, res) => {
  try {
    const invitations = await getMyRepositoryInvitations(req.user.id);

    return res.status(200).json({
      success: true,
      count: invitations.length,
      invitations
    });
  } catch (error) {
    console.error("Get invitations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch invitations"
    });
  }
};
