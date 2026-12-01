
import { supabaseAdmin } from "../config/supabase.js";

export const createRepositoryInvitation = async ({
  repositoryId,
  invitedBy,
  invitedUserId,
  role
}) => {
  // Only the repository owner can invite users
  const { data: repository, error: repositoryError } =
    await supabaseAdmin
      .from("repositories")
      .select("id, owner_id")
      .eq("id", repositoryId)
      .maybeSingle();

  if (repositoryError) throw new Error(repositoryError.message);
  if (!repository) throw new Error("Repository not found");

  if (repository.owner_id !== invitedBy) {
    throw new Error("Only the repository owner can invite members");
  }

  if (invitedUserId === invitedBy) {
    throw new Error("You cannot invite yourself");
  }

  if (!["EDITOR", "VIEWER"].includes(role)) {
    throw new Error("Invalid invitation role");
  }

  // Check whether the user is already a member
  const { data: existingMember, error: memberError } =
    await supabaseAdmin
      .from("repository_members")
      .select("id")
      .eq("repository_id", repositoryId)
      .eq("user_id", invitedUserId)
      .maybeSingle();

  if (memberError) throw new Error(memberError.message);

  if (existingMember) {
    throw new Error("User is already a repository member");
  }

  // Check for an existing pending invitation
  const { data: existingInvitation, error: invitationError } =
    await supabaseAdmin
      .from("invitations")
      .select("id")
      .eq("repository_id", repositoryId)
      .eq("invited_user_id", invitedUserId)
      .eq("status", "PENDING")
      .maybeSingle();

  if (invitationError) throw new Error(invitationError.message);

  if (existingInvitation) {
    throw new Error("A pending invitation already exists");
  }

  // Invitation expires after 7 days
  const expiresAt = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: invitation, error } = await supabaseAdmin
    .from("invitations")
    .insert({
      repository_id: repositoryId,
      invited_by: invitedBy,
      invited_user_id: invitedUserId,
      role,
      status: "PENDING",
      expires_at: expiresAt
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  return invitation;
};


export const respondToRepositoryInvitation = async ({
  invitationId,
  userId,
  action
}) => {
  if (!["ACCEPTED", "REJECTED"].includes(action)) {
    throw new Error("Invalid invitation action");
  }

  // Find invitation
  const { data: invitation, error } = await supabaseAdmin
    .from("invitations")
    .select("*")
    .eq("id", invitationId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!invitation) throw new Error("Invitation not found");

  // Only the invited user can respond
  if (invitation.invited_user_id !== userId) {
    throw new Error("You are not authorized to respond to this invitation");
  }

  if (invitation.status !== "PENDING") {
    throw new Error("This invitation is no longer pending");
  }

  // Check expiry
  if (
    invitation.expires_at &&
    new Date(invitation.expires_at) <= new Date()
  ) {
    const { error: expiryError } = await supabaseAdmin
      .from("invitations")
      .update({ status: "EXPIRED" })
      .eq("id", invitationId)
      .eq("status", "PENDING");

    if (expiryError) throw new Error(expiryError.message);

    throw new Error("This invitation has expired");
  }

  // Reject invitation
  if (action === "REJECTED") {
    const { data, error: rejectError } = await supabaseAdmin
      .from("invitations")
      .update({ status: "REJECTED" })
      .eq("id", invitationId)
      .eq("status", "PENDING")
      .select()
      .maybeSingle();

    if (rejectError) throw new Error(rejectError.message);
    if (!data) throw new Error("Invitation has already been processed");

    return data;
  }

  // Check whether user is already a member
  const { data: existingMember, error: memberError } =
    await supabaseAdmin
      .from("repository_members")
      .select("id")
      .eq("repository_id", invitation.repository_id)
      .eq("user_id", userId)
      .maybeSingle();

  if (memberError) throw new Error(memberError.message);

  if (existingMember) {
    throw new Error("You are already a repository member");
  }

  // Add user to repository
  const { error: insertError } = await supabaseAdmin
    .from("repository_members")
    .insert({
      repository_id: invitation.repository_id,
      user_id: userId,
      role: invitation.role
    });

  if (insertError) throw new Error(insertError.message);

  // Mark invitation as accepted
  const { data, error: acceptError } = await supabaseAdmin
    .from("invitations")
    .update({ status: "ACCEPTED" })
    .eq("id", invitationId)
    .eq("status", "PENDING")
    .select()
    .maybeSingle();

  if (acceptError || !data) {
    throw new Error(
      acceptError?.message || "Invitation has already been processed"
    );
  }

  return data;
};


export const getMyRepositoryInvitations = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("invitations")
    .select(`
      id,
      repository_id,
      invited_by,
      invited_user_id,
      role,
      status,
      expires_at,
      created_at,
      repositories (
        id,
        name,
        slug,
        description,
        visibility
      ),
      profiles:profiles!invitations_invited_by_fkey (
        username,
        display_name,
        avatar_url
      )
    `)
    .eq("invited_user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return data || [];
};