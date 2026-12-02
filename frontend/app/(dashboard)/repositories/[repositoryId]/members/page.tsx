
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  getRepositoryMembers,
  updateRepositoryMemberRole,
  removeRepositoryMember,
  type RepositoryMember,
} from "@/services/repository.service";
import {
  searchUsers,
  inviteRepositoryMember,
  type SearchUser,
} from "@/services/invitation.service";
import {
  Users,
  Loader2,
  UserCircle,
  Search,
  UserPlus,
  Trash2,
  Crown,
  ShieldCheck,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  UsersRound,
} from "lucide-react";

export default function RepositoryMembersPage() {
  const params = useParams();
  const repositoryId = params.repositoryId as string;
  const { user, loading: authLoading } = useAuth();

  const [isOwner, setIsOwner] = useState(false);
  const [members, setMembers] = useState<RepositoryMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<SearchUser | null>(null);
  const [role, setRole] = useState<"EDITOR" | "VIEWER">("EDITOR");
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");

  const [processingMemberId, setProcessingMemberId] = useState<string | null>(
    null,
  );
  const [actionMessage, setActionMessage] = useState("");

  const fetchMembers = async () => {
    try {
      const response = await getRepositoryMembers(repositoryId);
      setMembers(response.members);

      const currentMember = response.members.find(
        (member) => member.user_id === user?.id,
      );

      setIsOwner(currentMember?.role === "OWNER");
    } catch (err) {
      console.error("Failed to fetch members:", err);
      setError("Unable to load repository members.");
    }
  };

  useEffect(() => {
    if (!repositoryId || authLoading) return;

    const load = async () => {
      try {
        setLoading(true);
        await fetchMembers();
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [repositoryId, user?.id, authLoading]);

  useEffect(() => {
    if (query.trim().length < 2 || selectedUser) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const results = await searchUsers(query.trim());
        const existingIds = new Set(members.map((member) => member.user_id));

        setSearchResults(results.filter((item) => !existingIds.has(item.id)));
      } catch (err) {
        console.error("User search failed:", err);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query, selectedUser, members]);

  const handleInvite = async () => {
    if (!selectedUser) return;

    try {
      setSending(true);
      setInviteMessage("");

      await inviteRepositoryMember(repositoryId, selectedUser.id, role);

      setInviteMessage(`Invitation sent to @${selectedUser.username}.`);
      setSelectedUser(null);
      setQuery("");
      setSearchResults([]);
    } catch (err: any) {
      setInviteMessage(
        err.response?.data?.message || "Failed to send invitation.",
      );
    } finally {
      setSending(false);
    }
  };

  const handleRoleChange = async (
    member: RepositoryMember,
    newRole: "EDITOR" | "VIEWER",
  ) => {
    if (member.role === newRole) return;

    try {
      setProcessingMemberId(member.id);
      setActionMessage("");

      await updateRepositoryMemberRole(repositoryId, member.id, newRole);

      setMembers((current) =>
        current.map((item) =>
          item.id === member.id ? { ...item, role: newRole } : item,
        ),
      );

      setActionMessage("Member role updated successfully.");
    } catch (err: any) {
      setActionMessage(
        err.response?.data?.message || "Failed to update member role.",
      );
    } finally {
      setProcessingMemberId(null);
    }
  };

  const handleRemoveMember = async (member: RepositoryMember) => {
    const name =
      member.profile?.display_name ||
      member.profile?.username ||
      "this member";

    if (
      !window.confirm(
        `Are you sure you want to remove ${name} from this repository?`,
      )
    ) {
      return;
    }

    try {
      setProcessingMemberId(member.id);
      setActionMessage("");

      await removeRepositoryMember(repositoryId, member.id);

      setMembers((current) =>
        current.filter((item) => item.id !== member.id),
      );

      setActionMessage(`${name} was removed from the repository.`);
    } catch (err: any) {
      setActionMessage(
        err.response?.data?.message || "Failed to remove member.",
      );
    } finally {
      setProcessingMemberId(null);
    }
  };

  const ownerCount = members.filter((member) => member.role === "OWNER").length;
  const editorCount = members.filter((member) => member.role === "EDITOR").length;
  const viewerCount = members.filter((member) => member.role === "VIEWER").length;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto mt-10 max-w-3xl rounded-xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-500">
        {error}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
            <UsersRound size={16} />
            Repository
            <span>/</span>
            Members
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Members
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage people and their permissions in this repository.
          </p>
        </div>

        <div className="flex w-fit items-center gap-3 rounded-xl border bg-card px-4 py-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Users size={20} />
          </div>
          <div>
            <p className="text-xl font-bold leading-none">{members.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">Total members</p>
          </div>
        </div>
      </div>

      {/* Member statistics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border bg-card p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
            <Crown size={19} />
          </div>
          <div>
            <p className="text-xl font-bold">{ownerCount}</p>
            <p className="text-xs text-muted-foreground">Owners</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border bg-card p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
            <ShieldCheck size={19} />
          </div>
          <div>
            <p className="text-xl font-bold">{editorCount}</p>
            <p className="text-xs text-muted-foreground">Editors</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border bg-card p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
            <Eye size={19} />
          </div>
          <div>
            <p className="text-xl font-bold">{viewerCount}</p>
            <p className="text-xs text-muted-foreground">Viewers</p>
          </div>
        </div>
      </div>

      {/* Invite member */}
      {isOwner && (
        <section className="overflow-hidden rounded-2xl border bg-card">
          <div className="border-b p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserPlus size={20} />
              </div>
              <div>
                <h2 className="font-semibold">Invite people</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add collaborators to work on this repository together.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-5 sm:p-6">
            <div className="relative">
              <div className="flex items-center gap-3 rounded-xl border bg-background px-4 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10">
                <Search size={18} className="shrink-0 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedUser(null);
                    setInviteMessage("");
                  }}
                  placeholder="Search by username..."
                  className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  disabled={sending}
                />
                {searching && (
                  <Loader2
                    size={17}
                    className="shrink-0 animate-spin text-muted-foreground"
                  />
                )}
                {query && !searching && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setSelectedUser(null);
                      setSearchResults([]);
                    }}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X size={17} />
                  </button>
                )}
              </div>

              {searchResults.length > 0 && !selectedUser && (
                <div className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border bg-card shadow-xl">
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      type="button"
                      onClick={() => {
                        setSelectedUser(result);
                        setQuery(result.username);
                        setSearchResults([]);
                      }}
                      className="flex w-full items-center gap-3 border-b p-3 text-left last:border-0 hover:bg-muted/60"
                    >
                      {result.avatar_url ? (
                        <img
                          src={result.avatar_url}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <UserCircle className="h-10 w-10 text-muted-foreground" />
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {result.display_name || result.username}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          @{result.username}
                        </p>
                      </div>

                      <UserPlus
                        size={17}
                        className="ml-auto text-muted-foreground"
                      />
                    </button>
                  ))}
                </div>
              )}

              {query.trim().length >= 2 &&
                !searching &&
                !selectedUser &&
                searchResults.length === 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    No available users found.
                  </p>
                )}
            </div>

            {selectedUser && (
              <div className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  {selectedUser.avatar_url ? (
                    <img
                      src={selectedUser.avatar_url}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <UserCircle className="h-10 w-10 text-muted-foreground" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {selectedUser.display_name || selectedUser.username}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      @{selectedUser.username}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(null);
                    setQuery("");
                  }}
                  className="text-left text-xs font-medium text-muted-foreground hover:text-foreground sm:text-right"
                >
                  Change user
                </button>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <label className="mb-2 block text-xs font-medium text-muted-foreground">
                  Assign role
                </label>
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as "EDITOR" | "VIEWER")
                  }
                  className="h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none focus:border-primary"
                >
                  <option value="EDITOR">Editor — Can create and edit blogs</option>
                  <option value="VIEWER">Viewer — Can only view content</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleInvite}
                  disabled={!selectedUser || sending}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                  {sending ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <UserPlus size={17} />
                  )}
                  Send invitation
                </button>
              </div>
            </div>

            {inviteMessage && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                {inviteMessage.includes("sent") ? (
                  <CheckCircle2 size={16} className="text-emerald-500" />
                ) : (
                  <AlertCircle size={16} className="text-red-500" />
                )}
                {inviteMessage}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Members list */}
      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-col gap-2 border-b p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">People with access</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {members.length} {members.length === 1 ? "person has" : "people have"} access to this repository.
            </p>
          </div>
          <span className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {members.length} members
          </span>
        </div>

        {actionMessage && (
          <div className="flex items-center gap-2 border-b bg-muted/30 px-5 py-3 text-sm text-muted-foreground">
            {actionMessage.includes("successfully") ||
            actionMessage.includes("removed") ? (
              <CheckCircle2 size={16} className="text-emerald-500" />
            ) : (
              <AlertCircle size={16} className="text-red-500" />
            )}
            {actionMessage}
          </div>
        )}

        {members.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
              <Users size={25} className="text-muted-foreground" />
            </div>
            <h3 className="font-semibold">No members found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Repository members will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {members.map((member) => {
              const busy = processingMemberId === member.id;
              const displayName =
                member.profile?.display_name ||
                member.profile?.username ||
                "Unknown user";

              return (
                <div
                  key={member.id}
                  className="flex flex-col gap-4 px-5 py-4 transition hover:bg-muted/20 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {member.profile?.avatar_url ? (
                      <img
                        src={member.profile.avatar_url}
                        alt=""
                        className="h-11 w-11 shrink-0 rounded-full border object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted">
                        <UserCircle
                          size={25}
                          className="text-muted-foreground"
                        />
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {displayName}
                        {member.user_id === user?.id && (
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            (You)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member.profile?.username
                          ? `@${member.profile.username}`
                          : member.user_id}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {member.role === "OWNER" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                        <Crown size={13} />
                        Owner
                      </span>
                    ) : (
                      <>
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            member.role === "EDITOR"
                              ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {member.role === "EDITOR" ? "Editor" : "Viewer"}
                        </span>

                        {isOwner && (
                          <>
                            <select
                              value={member.role}
                              disabled={busy}
                              onChange={(e) =>
                                handleRoleChange(
                                  member,
                                  e.target.value as "EDITOR" | "VIEWER",
                                )
                              }
                              className="h-9 rounded-lg border bg-background px-2 text-xs outline-none focus:border-primary disabled:opacity-50"
                              aria-label={`Change role for ${displayName}`}
                            >
                              <option value="EDITOR">Editor</option>
                              <option value="VIEWER">Viewer</option>
                            </select>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRemoveMember(member)}
                              title="Remove member"
                              aria-label={`Remove ${displayName}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border text-muted-foreground transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-500 disabled:opacity-40"
                            >
                              {busy ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
