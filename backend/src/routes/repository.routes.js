import { Router } from "express";

import {
  create,
  getMine,
  getOne,
  update,
  remove,
  getShared,
  archive,
  getArchived,
  restore,
} from "../controllers/repository.controller.js";

import { getMembers } from "../controllers/repository-member.controller.js";

import {
  getMyInvitations,
  inviteMember,
  respondToInvitation,
} from "../controllers/repository-invitation.controller.js";

import {
  requireRepositoryMember,
  requireRepositoryAccess,
  requireRepositoryRole,
  requireActiveRepository,
} from "../middleware/repository.middleware.js";

import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", requireAuth, create);

router.get("/", requireAuth, getMine);

router.get("/invitations", requireAuth, getMyInvitations);

// Shared repositories — MUST be before /:repositoryId
router.get("/shared", requireAuth, getShared);

router.get("/archived", requireAuth, getArchived);

router.patch(
  "/:repositoryId/restore",
  requireAuth,
  requireRepositoryAccess,
  requireRepositoryRole("OWNER"),
  restore
);
// Dynamic repository route
router.get("/:repositoryId", requireAuth, getOne);

router.patch(
  "/:repositoryId",
  requireAuth,
  requireRepositoryAccess,
  requireRepositoryRole("OWNER"),
  requireActiveRepository,
  update
);

router.patch(
  "/:repositoryId/archive",
  requireAuth,
  requireRepositoryAccess,
  requireRepositoryRole("OWNER"),
  archive
);

router.delete(
  "/:repositoryId",
  requireAuth,
  requireRepositoryAccess,
  requireRepositoryRole("OWNER"),
  remove
);

router.get(
  "/:repositoryId/members",
  requireAuth,
  requireRepositoryMember,
  getMembers,
);

// Send repository invitation
router.post("/:repositoryId/invitations", requireAuth, inviteMember);

// Accept or reject invitation
router.post(
  "/invitations/:invitationId/respond",
  requireAuth,
  respondToInvitation,
);

export default router;
