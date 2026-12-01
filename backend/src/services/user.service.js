import { supabaseAdmin } from "../config/supabase.js";

export const searchUsers = async (query, currentUserId) => {
  const search = query.trim();

  if (search.length < 2) {
    return [];
  }

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .ilike("username", `%${search}%`)
    .neq("id", currentUserId)
    .limit(10);

  if (error) {
    throw new Error(error.message);
  }

  return data || [];
};