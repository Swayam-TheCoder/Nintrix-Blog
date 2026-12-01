
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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
} from "lucide-react";

export default function RepositoryMembersPage() {
  const params = useParams();
  const repositoryId = params.repositoryId as string;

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

  const [processingMemberId, setProcessingMemberId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  const fetchMembers = async () => {
    try {
      const response = await getRepositoryMembers(repositoryId);
      setMembers(response.members);
    } catch (err) {
      console.error("Failed to fetch members:", err);
      setError("Unable to load repository members.");
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        await fetchMembers();
      } finally {
        setLoading(false);
      }
    };

    if (repositoryId) load();
  }, [repositoryId]);

  // Search users
  useEffect(() => {
    if (query.trim().length < 2 || selectedUser) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const results = await searchUsers(query.trim());

        const existingIds = new Set(
          members.map((member) => member.user_id)
        );

        setSearchResults(
          results.filter((user) => !existingIds.has(user.id))
        );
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

      await inviteRepositoryMember(
        repositoryId,
        selectedUser.id,
        role
      );

      setInviteMessage(`Invitation sent to @${selectedUser.username}.`);
      setSelectedUser(null);
      setQuery("");
      setSearchResults([]);
    } catch (err: any) {
      setInviteMessage(
        err.response?.data?.message || "Failed to send invitation."
      );
    } finally {
      setSending(false);
    }
  };

  // Change member role
  const handleRoleChange = async (
    member: RepositoryMember,
    newRole: "EDITOR" | "VIEWER"
  ) => {
    if (member.role === newRole) return;

    try {
      setProcessingMemberId(member.id);
      setActionMessage("");

      await updateRepositoryMemberRole(
        repositoryId,
        member.id,
        newRole
      );

      setMembers((current) =>
        current.map((item) =>
          item.id === member.id
            ? { ...item, role: newRole }
            : item
        )
      );

      setActionMessage("Member role updated successfully.");
    } catch (err: any) {
      setActionMessage(
        err.response?.data?.message || "Failed to update member role."
      );
    } finally {
      setProcessingMemberId(null);
    }
  };

  // Remove member
  const handleRemoveMember = async (member: RepositoryMember) => {
    const name =
      member.profile?.display_name ||
      member.profile?.username ||
      "this member";

    const confirmed = window.confirm(
      `Are you sure you want to remove ${name} from this repository?`
    );

    if (!confirmed) return;

    try {
      setProcessingMemberId(member.id);
      setActionMessage("");

      await removeRepositoryMember(repositoryId, member.id);

      setMembers((current) =>
        current.filter((item) => item.id !== member.id)
      );

      setActionMessage(`${name} was removed from the repository.`);
    } catch (err: any) {
      setActionMessage(
        err.response?.data?.message || "Failed to remove member."
      );
    } finally {
      setProcessingMemberId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (error) {
    return <div className="p-6 text-sm text-red-500">{error}</div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Repository Members</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            People who have access to this repository.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
          <Users className="h-4 w-4" />
          <span className="text-sm font-medium">
            {members.length} Members
          </span>
        </div>
      </div>

      {/* Invite Member */}
      <div className="space-y-5 rounded-xl border p-6">
        <div>
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            <h2 className="font-semibold">Invite a member</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Search for a registered user by username.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl border px-4">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedUser(null);
                setInviteMessage("");
              }}
              placeholder="Search username..."
              className="h-12 w-full bg-transparent text-sm outline-none"
              disabled={sending}
            />
            {searching && <Loader2 className="h-4 w-4 animate-spin" />}
          </div>

          {searchResults.length > 0 && !selectedUser && (
            <div className="max-h-56 divide-y overflow-y-auto rounded-xl border">
              {searchResults.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => {
                    setSelectedUser(user);
                    setQuery(user.username);
                    setSearchResults([]);
                  }}
                  className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted"
                >
                  {user.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <UserCircle className="h-10 w-10 text-muted-foreground" />
                  )}

                  <div>
                    <p className="text-sm font-medium">
                      {user.display_name || user.username}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      @{user.username}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {selectedUser && (
          <div className="flex items-center justify-between rounded-xl border p-3">
            <div className="flex items-center gap-3">
              <UserCircle className="h-9 w-9 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">
                  {selectedUser.display_name || selectedUser.username}
                </p>
                <p className="text-xs text-muted-foreground">
                  @{selectedUser.username}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedUser(null);
                setQuery("");
              }}
              className="text-xs text-muted-foreground"
            >
              Remove
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            value={role}
            onChange={(e) =>
              setRole(e.target.value as "EDITOR" | "VIEWER")
            }
            className="h-11 flex-1 rounded-xl border bg-background px-3 text-sm"
          >
            <option value="EDITOR">Editor</option>
            <option value="VIEWER">Viewer</option>
          </select>

          <button
            onClick={handleInvite}
            disabled={!selectedUser || sending}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm text-primary-foreground disabled:opacity-40"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Send invitation
          </button>
        </div>

        {inviteMessage && (
          <p className="text-sm text-muted-foreground">{inviteMessage}</p>
        )}
      </div>

      {/* Member List */}
      <div className="overflow-hidden rounded-xl border">
        <div className="border-b px-5 py-3">
          <h2 className="text-sm font-medium">
            Members ({members.length})
          </h2>
        </div>

        {actionMessage && (
          <p className="border-b px-5 py-3 text-sm text-muted-foreground">
            {actionMessage}
          </p>
        )}

        {members.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-medium">No members found</p>
          </div>
        ) : (
          <div className="divide-y">
            {members.map((member) => {
              const busy = processingMemberId === member.id;
              const isOwner = member.role === "OWNER";

              return (
                <div
                  key={member.id}
                  className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {member.profile?.avatar_url ? (
                      <img
                        src={member.profile.avatar_url}
                        alt=""
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <UserCircle className="h-10 w-10 text-muted-foreground" />
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {member.profile?.display_name ||
                          member.profile?.username ||
                          "Unknown user"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member.profile?.username
                          ? `@${member.profile.username}`
                          : member.user_id}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isOwner ? (
                      <span className="rounded-full border px-3 py-1 text-xs font-medium">
                        OWNER
                      </span>
                    ) : (
                      <>
                        <select
                          value={member.role}
                          disabled={busy}
                          onChange={(e) =>
                            handleRoleChange(
                              member,
                              e.target.value as "EDITOR" | "VIEWER"
                            )
                          }
                          className="h-9 rounded-lg border bg-background px-2 text-xs"
                        >
                          <option value="EDITOR">EDITOR</option>
                          <option value="VIEWER">VIEWER</option>
                        </select>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveMember(member)}
                          title="Remove member"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border text-muted-foreground transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-500 disabled:opacity-40"
                        >
                          {busy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
