import { supabaseAdmin } from "../config/supabase.js";

export const createBlog = async ({
  repositoryId,
  authorId,
  title,
  slug,
  content,
  excerpt
}) => {
  const { data, error } = await supabaseAdmin
    .from("blogs")
    .insert({
      repository_id: repositoryId,
      author_id: authorId,
      title,
      slug,
      content,
      excerpt,
      status: "DRAFT"
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error(
        "A blog with this slug already exists in this repository"
      );
    }

    throw new Error(error.message);
  }

  // Create initial version (v1)
  const { error: versionError } = await supabaseAdmin
    .from("blog_versions")
    .insert({
      blog_id: data.id,
      created_by: authorId,
      version_number: 1,
      title,
      content
    });

  if (versionError) {
    // Rollback blog if version creation fails
    await supabaseAdmin
      .from("blogs")
      .delete()
      .eq("id", data.id);

    throw new Error(versionError.message);
  }

  return data;
};

export const getBlogsByRepository = async (
  repositoryId
) => {
  const { data, error } = await supabaseAdmin
    .from("blogs")
    .select(`
      id,
      repository_id,
      author_id,
      title,
      slug,
      excerpt,
      status,
      published_at,
      created_at,
      updated_at
    `)
    .eq("repository_id", repositoryId)
    .order("created_at", {
      ascending: false
    });

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

export const getBlogById = async (
  repositoryId,
  blogId
) => {
  const { data, error } = await supabaseAdmin
    .from("blogs")
    .select("*")
    .eq("id", blogId)
    .eq("repository_id", repositoryId)
    .single();

  if (error || !data) {
    throw new Error("Blog not found");
  }

  return data;
};

export const updateBlog = async ({
  repositoryId,
  blogId,
  userId,
  updates
}) => {
  // Get current blog
  const { data: currentBlog, error: blogError } =
    await supabaseAdmin
      .from("blogs")
      .select("*")
      .eq("id", blogId)
      .eq("repository_id", repositoryId)
      .single();

  if (blogError || !currentBlog) {
    throw new Error("Blog not found");
  }

  // Get latest version number
  const { data: latestVersion, error: versionError } =
    await supabaseAdmin
      .from("blog_versions")
      .select("version_number")
      .eq("blog_id", blogId)
      .order("version_number", {
        ascending: false
      })
      .limit(1)
      .maybeSingle();

  if (versionError) {
    throw new Error(versionError.message);
  }

  const nextVersion =
    latestVersion?.version_number
      ? latestVersion.version_number + 1
      : 1;

  const newTitle =
    updates.title ?? currentBlog.title;

  const newContent =
    updates.content ?? currentBlog.content;

  // Create version snapshot
  const { error: createVersionError } =
    await supabaseAdmin
      .from("blog_versions")
      .insert({
        blog_id: blogId,
        created_by: userId,
        version_number: nextVersion,
        title: newTitle,
        content: newContent
      });

  if (createVersionError) {
    throw new Error(createVersionError.message);
  }

  // Update current blog
  const { data, error } = await supabaseAdmin
    .from("blogs")
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq("id", blogId)
    .eq("repository_id", repositoryId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

export const deleteBlog = async ({
  repositoryId,
  blogId
}) => {
  const { error } = await supabaseAdmin
    .from("blogs")
    .delete()
    .eq("id", blogId)
    .eq("repository_id", repositoryId);

  if (error) {
    throw new Error(error.message);
  }
};

export const changeBlogStatus = async ({
  repositoryId,
  blogId,
  status
}) => {
  const { data: blog, error: findError } =
    await supabaseAdmin
      .from("blogs")
      .select("id, status")
      .eq("id", blogId)
      .eq("repository_id", repositoryId)
      .single();

  if (findError || !blog) {
    throw new Error("Blog not found");
  }

  // Publishing
  if (status === "PUBLISHED") {
    const { data, error } = await supabaseAdmin
      .from("blogs")
      .update({
        status: "PUBLISHED",
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq("id", blogId)
      .eq("repository_id", repositoryId)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  // Move back to draft
  if (status === "DRAFT") {
    const { data, error } = await supabaseAdmin
      .from("blogs")
      .update({
        status: "DRAFT",
        published_at: null,
        updated_at: new Date().toISOString()
      })
      .eq("id", blogId)
      .eq("repository_id", repositoryId)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  throw new Error("Invalid blog status");
};

export const archiveBlog = async ({
  repositoryId,
  blogId
}) => {
  const { data, error } = await supabaseAdmin
    .from("blogs")
    .update({
      status: "ARCHIVED",
      updated_at: new Date().toISOString()
    })
    .eq("id", blogId)
    .eq("repository_id", repositoryId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};


export const getArchivedBlogs = async (userId) => {
  // Get repositories owned by this user
  const { data: repositories, error: repoError } =
    await supabaseAdmin
      .from("repositories")
      .select("id, name")
      .eq("owner_id", userId);

  if (repoError) {
    throw new Error(repoError.message);
  }

  const repositoryIds = repositories.map((repo) => repo.id);

  if (repositoryIds.length === 0) {
    return [];
  }

  // Get archived blogs from those repositories
  const { data, error } = await supabaseAdmin
    .from("blogs")
    .select("*")
    .in("repository_id", repositoryIds)
    .eq("status", "ARCHIVED")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data.map((blog) => ({
    ...blog,
    repository_name:
      repositories.find((repo) => repo.id === blog.repository_id)?.name
  }));
};

export const restoreBlog = async ({
  blogId,
  userId
}) => {
  // Find the blog and its repository
  const { data: blog, error: findError } =
    await supabaseAdmin
      .from("blogs")
      .select("id, repository_id, status")
      .eq("id", blogId)
      .single();

  if (findError || !blog) {
    throw new Error("Blog not found");
  }

  // Verify repository ownership
  const { data: repository, error: repoError } =
    await supabaseAdmin
      .from("repositories")
      .select("owner_id")
      .eq("id", blog.repository_id)
      .single();

  if (repoError || !repository) {
    throw new Error("Repository not found");
  }

  if (repository.owner_id !== userId) {
    throw new Error("Only the repository owner can restore this blog");
  }

  if (blog.status !== "ARCHIVED") {
    throw new Error("Blog is not archived");
  }

  const { data, error } = await supabaseAdmin
    .from("blogs")
    .update({
      status: "DRAFT",
      updated_at: new Date().toISOString()
    })
    .eq("id", blogId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};
