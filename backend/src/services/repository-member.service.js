
import { supabaseAdmin } from "../config/supabase.js";

export const getRepositoryMembers = async (repositoryId) => {
  // Fetch repository memberships
  const { data: members, error } = await supabaseAdmin
    .from("repository_members")
    .select("id, repository_id, user_id, role, created_at")
    .eq("repository_id", repositoryId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  if (!members || members.length === 0) {
    return [];
  }

  // Fetch profile information for all members
  const userIds = members.map((member) => member.user_id);

  const { data: profiles, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .in("id", userIds);

  if (profileError) {
    throw new Error(profileError.message);
  }

  // Combine membership and profile information
  return members.map((member) => ({
    ...member,
    profile:
      profiles?.find((profile) => profile.id === member.user_id) || null
  }));
};
