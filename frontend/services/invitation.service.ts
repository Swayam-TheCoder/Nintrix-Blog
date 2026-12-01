import { api } from "@/lib/api";

export interface Invitation {
  id: string;
  repository_id: string;
  invited_by: string;
  invited_user_id: string;

  role: "EDITOR" | "VIEWER";
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";

  expires_at: string | null;
  created_at: string;

  repositories: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    visibility: "PUBLIC" | "PRIVATE";
  } | null;

  profiles: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

export const getMyInvitations = async (): Promise<Invitation[]> => {
  const response = await api.get("/repositories/invitations");
  return response.data.invitations;
};

export const inviteRepositoryMember = async (
  repositoryId: string,
  invitedUserId: string,
  role: "EDITOR" | "VIEWER"
) => {
  const response = await api.post(
    `/repositories/${repositoryId}/invitations`,
    { invitedUserId, role }
  );

  return response.data.invitation;
};

export const respondToInvitation = async (
  invitationId: string,
  status: "ACCEPTED" | "REJECTED"
) => {
  const response = await api.post(
    `/repositories/invitations/${invitationId}/respond`,
    { action: status }
  );

  return response.data.invitation;
};

export interface SearchUser {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
}

export const searchUsers = async (
  query: string
): Promise<SearchUser[]> => {
  const response = await api.get("/users/search", {
    params: { q: query },
  });

  return response.data.users;
};