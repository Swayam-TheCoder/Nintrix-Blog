import { api } from "@/lib/api";

export type RepositoryVisibility = "PUBLIC" | "PRIVATE";

export interface Repository {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  visibility: RepositoryVisibility;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface CreateRepositoryData {
  name: string;
  slug: string;
  description?: string;
  visibility: RepositoryVisibility;
}
export interface RepositoryPagination {
  repositories: Repository[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const getMyRepositories = async (
  page?: number,
  limit?: number
): Promise<RepositoryPagination> => {
  const response = await api.get("/repositories", {
    params: {
      page,
      limit,
    },
  });

  return response.data;
};


export const getRepository = async (repositoryId: string) => {
  const response = await api.get(`/repositories/${repositoryId}`);

  return response.data.repository;
};

export const createRepository = async (
  data: CreateRepositoryData
) => {
  const response = await api.post("/repositories", data);

  return response.data;
};

export const updateRepository = async (
  repositoryId: string,
  data: Partial<CreateRepositoryData>,
) => {
  const response = await api.patch(`/repositories/${repositoryId}`, data);

  return response.data;
};

export const archiveRepository = async (repositoryId: string) => {
  const response = await api.patch(
    `/repositories/${repositoryId}/archive`
  );

  return response.data;
};

export const deleteRepository = async (repositoryId: string) => {
  const response = await api.delete(`/repositories/${repositoryId}`);

  return response.data;
};


export interface RepositoryMember {
  id: string;
  repository_id: string;
  user_id: string;
  role: "OWNER" | "EDITOR" | "VIEWER";
  created_at: string;
  profile: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

export const getRepositoryMembers = async (
  repositoryId: string
): Promise<{
  success: boolean;
  count: number;
  members: RepositoryMember[];
}> => {
  const response = await api.get(
    `/repositories/${repositoryId}/members`
  );

  return response.data;
};

export const updateRepositoryMemberRole = async (
  repositoryId: string,
  memberId: string,
  role: "EDITOR" | "VIEWER"
) => {
  const response = await api.patch(
    `/repositories/${repositoryId}/members/${memberId}`,
    { role }
  );

  return response.data.member;
};

export const removeRepositoryMember = async (
  repositoryId: string,
  memberId: string
) => {
  const response = await api.delete(
    `/repositories/${repositoryId}/members/${memberId}`
  );

  return response.data;
};

export interface SharedRepository extends Repository {
  role: "EDITOR" | "VIEWER";
}

export const getSharedRepositories = async (): Promise<SharedRepository[]> => {
  const response = await api.get("/repositories/shared");
  return response.data.repositories;
};


export const getArchivedRepositories = async (): Promise<Repository[]> => {
  const response = await api.get("/repositories/archived");
  return response.data.repositories;
};

export const restoreRepository = async (repositoryId: string) => {
  const response = await api.patch(
    `/repositories/${repositoryId}/restore`
  );

  return response.data;
};