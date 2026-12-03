import { supabaseAdmin } from "../config/supabase.js";

export const createRepository = async ({
  ownerId,
  name,
  slug,
  description,
  visibility
}) => {
  const { data: repository, error } = await supabaseAdmin
    .from("repositories")
    .insert({
      owner_id: ownerId,
      name,
      slug,
      description,
      visibility
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  // Add owner as repository member
  const { error: memberError } = await supabaseAdmin
    .from("repository_members")
    .insert({
      repository_id: repository.id,
      user_id: ownerId,
      role: "OWNER"
    });

  if (memberError) {
    // Cleanup repository if owner membership fails
    await supabaseAdmin
      .from("repositories")
      .delete()
      .eq("id", repository.id);

    throw new Error(memberError.message);
  }

  return repository;
};

export const getMyRepositories = async (
  userId,
  page = 1,
  limit = 6
) => {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const {
    data,
    error,
    count,
  } = await supabaseAdmin
    .from("repositories")
    .select("*", { count: "exact" })
    .eq("owner_id", userId)
    .is("archived_at", null)
    .order("created_at", {
      ascending: false,
    })
    .range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return {
    repositories: data,
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil(
      (count || 0) / limit
    ),
  };
};


export const getSharedRepositories = async (userId) => {
  // Find repositories where the user is a member
  const { data: memberships, error: memberError } = await supabaseAdmin
    .from("repository_members")
    .select("repository_id, role")
    .eq("user_id", userId)
    .neq("role", "OWNER");

  if (memberError) {
    throw new Error(memberError.message);
  }

  if (!memberships || memberships.length === 0) {
    return [];
  }

  const repositoryIds = memberships.map(
    (membership) => membership.repository_id
  );

  // Fetch the actual repositories
  const { data: repositories, error: repositoryError } =
    await supabaseAdmin
      .from("repositories")
      .select("*")
      .in("id", repositoryIds)
      .neq("owner_id", userId)
      .order("created_at", { ascending: false });

  if (repositoryError) {
    throw new Error(repositoryError.message);
  }

  // Attach the user's role to each repository
  return repositories.map((repository) => ({
    ...repository,
    role: memberships.find(
      (membership) => membership.repository_id === repository.id
    )?.role,
  }));
};


export const getRepositoryById = async (repositoryId, userId) => {
  const { data: repository, error } = await supabaseAdmin
    .from("repositories")
    .select("*")
    .eq("id", repositoryId)
    .single();

  if (error) {
    throw new Error("Repository not found");
  }

  // Public repository
  if (repository.visibility === "PUBLIC") {
    return repository;
  }

  // Owner
  if (repository.owner_id === userId) {
    return repository;
  }

  // Check membership
  const { data: member } = await supabaseAdmin
    .from("repository_members")
    .select("role")
    .eq("repository_id", repositoryId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!member) {
    throw new Error("You do not have access to this repository");
  }

  return repository;
};

export const updateRepository = async (
  repositoryId,
  userId,
  updates
) => {
  // Only owner can update repository settings
  const { data: repository, error: findError } =
    await supabaseAdmin
      .from("repositories")
      .select("owner_id")
      .eq("id", repositoryId)
      .single();

  if (findError) {
    throw new Error("Repository not found");
  }

  if (repository.owner_id !== userId) {
    throw new Error(
      "Only the repository owner can update this repository"
    );
  }

  const { data, error } = await supabaseAdmin
    .from("repositories")
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq("id", repositoryId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

export const deleteRepository = async (
  repositoryId,
  userId
) => {
  const { data: repository, error: findError } =
    await supabaseAdmin
      .from("repositories")
      .select("owner_id")
      .eq("id", repositoryId)
      .single();

  if (findError) {
    throw new Error("Repository not found");
  }

  if (repository.owner_id !== userId) {
    throw new Error(
      "Only the repository owner can delete this repository"
    );
  }

  const { error } = await supabaseAdmin
    .from("repositories")
    .delete()
    .eq("id", repositoryId);

  if (error) {
    throw new Error(error.message);
  }
};

export const archiveRepository = async (repositoryId, userId) => {
  const { data: repository, error: findError } = await supabaseAdmin
    .from("repositories")
    .select("owner_id, archived_at")
    .eq("id", repositoryId)
    .single();

  if (findError || !repository) {
    throw new Error("Repository not found");
  }

  if (repository.owner_id !== userId) {
    throw new Error("Only the repository owner can archive this repository");
  }

  if (repository.archived_at) {
    throw new Error("Repository is already archived");
  }

  const { data, error } = await supabaseAdmin
    .from("repositories")
    .update({
      archived_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", repositoryId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

export const getArchivedRepositories = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("repositories")
    .select("*")
    .eq("owner_id", userId)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

export const restoreRepository = async (repositoryId, userId) => {
  const { data: repository, error: findError } = await supabaseAdmin
    .from("repositories")
    .select("owner_id, archived_at")
    .eq("id", repositoryId)
    .single();

  if (findError || !repository) {
    throw new Error("Repository not found");
  }

  if (repository.owner_id !== userId) {
    throw new Error("Only the repository owner can restore this repository");
  }

  if (!repository.archived_at) {
    throw new Error("Repository is not archived");
  }

  const { data, error } = await supabaseAdmin
    .from("repositories")
    .update({
      archived_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", repositoryId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};