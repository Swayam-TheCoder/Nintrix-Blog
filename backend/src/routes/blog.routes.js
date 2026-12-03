import { Router } from "express";

import {
  create,
  getAll,
  getOne,
  update,
  remove,
  archive,
  changeStatus
} from "../controllers/blog.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";

import {
  requireActiveRepository,
  requireRepositoryAccess,
  requireRepositoryMember,
  requireRepositoryRole
} from "../middleware/repository.middleware.js";
import { getArchived, restore } from "../controllers/blog.controller.js";

const router = Router();


// Get archived blogs
router.get(
  "/archived",
  requireAuth,
  getArchived
);

// Restore archived blog
router.patch(
  "/archived/:blogId/restore",
  requireAuth,
  restore
);

router.post(
  "/:repositoryId/blogs",
  requireAuth,
  requireRepositoryMember,
  requireRepositoryRole("OWNER", "EDITOR"),
  requireActiveRepository,
  create
);

// Get all blogs
router.get(
  "/:repositoryId/blogs",
  requireAuth,
  requireRepositoryAccess,
  getAll
);

// Get one blog
router.get(
  "/:repositoryId/blogs/:blogId",
  requireAuth,
  requireRepositoryAccess,
  getOne
);

router.patch(
  "/:repositoryId/blogs/:blogId",
  requireAuth,
  requireRepositoryMember,
  requireRepositoryRole("OWNER", "EDITOR"),
  requireActiveRepository,
  update
);

router.delete(
  "/:repositoryId/blogs/:blogId",
  requireAuth,
  requireRepositoryMember,
  requireRepositoryRole("OWNER"),
  requireActiveRepository,
  remove
);

router.patch(
  "/:repositoryId/blogs/:blogId/status",
  requireAuth,
  requireRepositoryMember,
  requireRepositoryRole("OWNER", "EDITOR"),
  requireActiveRepository,
  changeStatus
);

router.patch(
  "/:repositoryId/blogs/:blogId/archive",
  requireAuth,
  requireRepositoryMember,
  requireRepositoryRole("OWNER"),
  requireActiveRepository,
  archive
);

export default router;