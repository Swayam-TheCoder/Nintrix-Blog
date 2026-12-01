"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  getRepositoryMembers,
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
  CheckCircle2,
} from "lucide-react";

export default function RepositoryMembersPage() {
  const params = useParams();
  const repositoryId = params.repositoryId as string;

  const [members, setMembers] = useState<RepositoryMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Invitation states
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<SearchUser | null>(null);
  const [role, setRole] = useState<"EDITOR" | "VIEWER">("EDITOR");
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getRepositoryMembers(repositoryId);
        setMembers(response.members);
      } catch (err) {
        console.error("Failed to fetch members:", err);
        setError("Unable to load repository members.");
      } finally {
        setLoading(false);
      }
    };

    if (repositoryId) {
      fetchMembers();
    }
  }, [repositoryId]);

  // Search registered users
  useEffect(() => {
    if (query.trim().length < 2 || selectedUser) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true);

        const results = await searchUsers(query.trim());

        // Don't show users who are already repository members
        const existingMemberIds = new Set(
          members.map((member) => member.user_id),
        );

        setSearchResults(
          results.filter((user) => !existingMemberIds.has(user.id)),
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

      await inviteRepositoryMember(repositoryId, selectedUser.id, role);

      setInviteMessage(`Invitation sent to @${selectedUser.username}.`);

      setSelectedUser(null);
      setQuery("");
      setSearchResults([]);
    } catch (err: any) {
      console.error("Invitation failed:", err);

      setInviteMessage(
        err.response?.data?.message || "Failed to send invitation.",
      );
    } finally {
      setSending(false);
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
          <span className="text-sm font-medium">{members.length} Members</span>
        </div>
      </div>

      {/* Invite Member */}
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            <h2 className="font-semibold">Invite a member</h2>
          </div>

          <p className="mt-2 text-sm text-muted-foreground">
            Search for a registered NintrixBlog user by username.
          </p>
        </div>

        {/* Search */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 px-4">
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

          {/* Search Results - Normal document flow */}
          {searchResults.length > 0 && !selectedUser && (
            <div className="max-h-56 overflow-y-auto rounded-xl border border-white/10 divide-y divide-white/10">
              {searchResults.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => {
                    setSelectedUser(user);
                    setQuery(user.username);
                    setSearchResults([]);
                  }}
                  className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-white/5"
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

                  <div className="min-w-0">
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

          {query.trim().length >= 2 &&
            !searching &&
            searchResults.length === 0 &&
            !selectedUser && (
              <p className="text-xs text-muted-foreground">
                No matching users found.
              </p>
            )}
        </div>

        {/* Selected User */}
        {selectedUser && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-3">
              {selectedUser.avatar_url ? (
                <img
                  src={selectedUser.avatar_url}
                  alt=""
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <UserCircle className="h-10 w-10 text-muted-foreground" />
              )}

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
              type="button"
              onClick={() => {
                setSelectedUser(null);
                setQuery("");
              }}
              className="text-xs text-muted-foreground hover:text-white"
            >
              Remove
            </button>
          </div>
        )}

        {/* Role and Invite */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Repository role
            </label>

            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "EDITOR" | "VIEWER")}
              className="h-11 w-full rounded-xl border border-white/10 bg-background px-3 text-sm"
            >
              <option value="EDITOR">Editor — Can edit blogs</option>
              <option value="VIEWER">Viewer — Read only</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleInvite}
            disabled={!selectedUser || sending}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-medium text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Send invitation
          </button>
        </div>

        {inviteMessage && (
          <p className="text-sm text-muted-foreground">{inviteMessage}</p>
        )}
      </div>

      {/* Members List */}
      <div className="overflow-hidden rounded-xl border">
        <div className="border-b px-5 py-3">
          <h2 className="text-sm font-medium">Members ({members.length})</h2>
        </div>

        {members.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-medium">No members found</p>
          </div>
        ) : (
          <div className="divide-y">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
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

                <span className="shrink-0 rounded-full border px-3 py-1 text-xs font-medium">
                  {member.role}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
