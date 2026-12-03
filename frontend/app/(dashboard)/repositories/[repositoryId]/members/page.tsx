"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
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
  ArrowLeft,
  ChevronDown,
  Check,
} from "lucide-react";

// Shared faint outline styles
const line = "border-black/10 dark:border-white/10";
const divideLine = "divide-black/10 dark:divide-white/10";
const card = `rounded-xl border ${line} bg-black/[0.02] dark:bg-white/[0.03]`;
const field = `rounded-lg border ${line} bg-transparent text-sm outline-none transition focus:border-black/30 dark:focus:border-white/30`;

export default function RepositoryMembersPage() {
  const params = useParams();
  const router = useRouter();
  const repositoryId = params.repositoryId as string;
  const { user, loading: authLoading } = useAuth();

  const [roleOpen, setRoleOpen] = useState(false);
  const [openMemberMenu, setOpenMemberMenu] = useState<string | null>(null);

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
      member.profile?.display_name || member.profile?.username || "this member";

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

      setMembers((current) => current.filter((item) => item.id !== member.id));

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
  const editorCount = members.filter(
    (member) => member.role === "EDITOR",
  ).length;
  const viewerCount = members.filter(
    (member) => member.role === "VIEWER",
  ).length;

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
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-12 pt-6 sm:px-6">
      {/* Back button */}
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-2 rounded-lg border border-black/10 px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-black/5 hover:text-foreground dark:border-white/10 dark:hover:bg-white/5"
      >
        <ArrowLeft size={16} />
        Back
      </button>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Members
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage people and their permissions in this repository.
          </p>
        </div>

        <div className={`flex w-fit items-center gap-3 px-4 py-3 ${card}`}>
          <Users size={20} className="text-muted-foreground" />
          <div>
            <p className="text-xl font-bold leading-none">{members.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">Total members</p>
          </div>
        </div>
      </div>

      {/* Member statistics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className={`flex items-center gap-3 p-4 ${card}`}>
          <Crown size={20} className="text-amber-500" />
          <div>
            <p className="text-xl font-bold leading-none">{ownerCount}</p>
            <p className="mt-1 text-xs text-muted-foreground">Owners</p>
          </div>
        </div>

        <div className={`flex items-center gap-3 p-4 ${card}`}>
          <ShieldCheck size={20} className="text-blue-500" />
          <div>
            <p className="text-xl font-bold leading-none">{editorCount}</p>
            <p className="mt-1 text-xs text-muted-foreground">Editors</p>
          </div>
        </div>

        <div className={`flex items-center gap-3 p-4 ${card}`}>
          <Eye size={20} className="text-emerald-500" />
          <div>
            <p className="text-xl font-bold leading-none">{viewerCount}</p>
            <p className="mt-1 text-xs text-muted-foreground">Viewers</p>
          </div>
        </div>
      </div>

      {/* Invite member */}
      {isOwner && (
        <section className={card}>
          <div className={`flex items-center gap-3 border-b p-5 ${line}`}>
            <UserPlus size={20} className="text-muted-foreground" />
            <div>
              <h2 className="font-semibold">Invite people</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Add collaborators to work on this repository together.
              </p>
            </div>
          </div>

          <div className="space-y-4 p-5">
            <div className="relative">
              <div
                className={`flex h-11 items-center gap-3 px-3 ${field} focus-within:border-black/30 dark:focus-within:border-white/30`}
              >
                <Search size={18} className="shrink-0 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedUser(null);
                    setInviteMessage("");
                  }}
                  placeholder="Search by username..."
                  className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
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
                <div
                  className={`absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-lg border bg-card shadow-lg ${line}`}
                >
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      type="button"
                      onClick={() => {
                        setSelectedUser(result);
                        setQuery(result.username);
                        setSearchResults([]);
                      }}
                      className={`flex w-full items-center gap-3 border-b p-3 text-left last:border-0 hover:bg-muted/60 ${line}`}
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
              <div
                className={`flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${line}`}
              >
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

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="relative flex-1">
                <label className="mb-2 block text-xs font-medium text-muted-foreground">
                  Assign role
                </label>

                <button
                  type="button"
                  onClick={() => setRoleOpen((o) => !o)}
                  className={`flex h-11 w-full items-center justify-between rounded-lg border px-3 text-sm font-medium shadow-sm transition ${
                    roleOpen
                      ? "border-purple-500 bg-purple-50 dark:bg-purple-950"
                      : "border-black/10 bg-white hover:border-purple-400 dark:border-white/10 dark:bg-[#1c1930] dark:hover:border-purple-500"
                  }`}
                >
                  <span className="text-foreground">
                    {role === "EDITOR"
                      ? "Editor — Can create and edit blogs"
                      : "Viewer — Can only view content"}
                  </span>

                  <ChevronDown
                    size={16}
                    className={`text-purple-600 transition-transform dark:text-purple-400 ${
                      roleOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {roleOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setRoleOpen(false)}
                    />

                    <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-purple-300 bg-white p-1.5 shadow-xl shadow-purple-500/10 dark:border-purple-500/40 dark:bg-[#211b38]">
                      {[
                        {
                          value: "EDITOR",
                          label: "Editor",
                          desc: "Can create and edit blogs",
                        },
                        {
                          value: "VIEWER",
                          label: "Viewer",
                          desc: "Can only view content",
                        },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setRole(opt.value as "EDITOR" | "VIEWER");
                            setRoleOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-3 text-left transition ${
                            role === opt.value
                              ? "bg-purple-100 text-purple-900 dark:bg-purple-500/20 dark:text-purple-200"
                              : "text-foreground hover:bg-purple-50 dark:hover:bg-purple-500/10"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold">{opt.label}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {opt.desc}
                            </p>
                          </div>

                          {role === opt.value && (
                            <Check
                              size={16}
                              className="text-purple-600 dark:text-purple-400"
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleInvite}
                disabled={!selectedUser || sending}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
              >
                {sending ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <UserPlus size={17} />
                )}
                Send invitation
              </button>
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
      <section className={card}>
        <div
          className={`flex flex-col gap-2 border-b p-5 sm:flex-row sm:items-center sm:justify-between ${line}`}
        >
          <div>
            <h2 className="font-semibold">People with access</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {members.length}{" "}
              {members.length === 1 ? "person has" : "people have"} access to
              this repository.
            </p>
          </div>
          <span className="w-fit text-xs font-medium text-muted-foreground">
            {members.length} members
          </span>
        </div>

        {actionMessage && (
          <div
            className={`flex items-center gap-2 border-b px-5 py-3 text-sm text-muted-foreground ${line}`}
          >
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
            <Users size={28} className="mx-auto mb-3 text-muted-foreground" />
            <h3 className="font-semibold">No members found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Repository members will appear here.
            </p>
          </div>
        ) : (
          <div className={`divide-y ${divideLine}`}>
            {members.map((member) => {
              const busy = processingMemberId === member.id;
              const displayName =
                member.profile?.display_name ||
                member.profile?.username ||
                "Unknown user";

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
                        className="h-11 w-11 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/5 dark:bg-white/10">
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
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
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
                            <div className="relative">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  setOpenMemberMenu(
                                    openMemberMenu === member.id
                                      ? null
                                      : member.id,
                                  )
                                }
                                aria-label={`Change role for ${displayName}`}
                                className={`flex h-9 min-w-[96px] items-center justify-between gap-2 rounded-lg border px-3 text-xs font-medium shadow-sm transition disabled:opacity-50 ${
                                  openMemberMenu === member.id
                                    ? "border-purple-500 bg-purple-50 dark:bg-purple-950"
                                    : "border-black/10 bg-white hover:border-purple-400 dark:border-white/10 dark:bg-[#1c1930] dark:hover:border-purple-500"
                                }`}
                              >
                                {member.role === "EDITOR" ? "Editor" : "Viewer"}

                                <ChevronDown
                                  size={14}
                                  className={`text-purple-600 transition-transform dark:text-purple-400 ${
                                    openMemberMenu === member.id
                                      ? "rotate-180"
                                      : ""
                                  }`}
                                />
                              </button>

                              {openMemberMenu === member.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-20"
                                    onClick={() => setOpenMemberMenu(null)}
                                  />

                                  <div className="absolute right-0 z-30 mt-2 min-w-[150px] rounded-xl border border-purple-300 bg-white p-1.5 shadow-xl shadow-purple-500/10 dark:border-purple-500/40 dark:bg-[#211b38]">
                                    {(["EDITOR", "VIEWER"] as const).map(
                                      (r) => (
                                        <button
                                          key={r}
                                          type="button"
                                          onClick={() => {
                                            setOpenMemberMenu(null);
                                            handleRoleChange(member, r);
                                          }}
                                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs transition ${
                                            member.role === r
                                              ? "bg-purple-100 text-purple-900 dark:bg-purple-500/20 dark:text-purple-200"
                                              : "text-foreground hover:bg-purple-50 dark:hover:bg-purple-500/10"
                                          }`}
                                        >
                                          {r === "EDITOR" ? "Editor" : "Viewer"}

                                          {member.role === r && (
                                            <Check
                                              size={14}
                                              className="text-purple-600 dark:text-purple-400"
                                            />
                                          )}
                                        </button>
                                      ),
                                    )}
                                  </div>
                                </>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRemoveMember(member)}
                              title="Remove member"
                              aria-label={`Remove ${displayName}`}
                              className={`flex h-9 w-9 items-center justify-center rounded-lg border text-muted-foreground transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-500 disabled:opacity-40 ${line}`}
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
