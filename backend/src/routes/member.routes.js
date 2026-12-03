import { Router } from "express";

import {
  createMember,
  listMembers,
  changeMemberRole,
  deleteMember,
} from "../controllers/member.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";
import { requireActiveRepository, requireRepositoryMember, requireRepositoryRole } from "../middleware/repository.middleware.js";

const router = Router();

router.post(
  "/:repositoryId/members",
  requireAuth,
  requireRepositoryMember,
  requireRepositoryRole("OWNER"),
  requireActiveRepository,
  createMember
);

router.get(
  "/:repositoryId/members",
  requireAuth,
  requireRepositoryMember,
  listMembers
);

router.patch(
  "/:repositoryId/members/:memberId",
  requireAuth,
  requireRepositoryMember,
  requireRepositoryRole("OWNER"),
  requireActiveRepository,
  changeMemberRole
);

router.delete(
  "/:repositoryId/members/:memberId",
  requireAuth,
  requireRepositoryMember,
  requireRepositoryRole("OWNER"),
  requireActiveRepository,
  deleteMember
);

export default router;
