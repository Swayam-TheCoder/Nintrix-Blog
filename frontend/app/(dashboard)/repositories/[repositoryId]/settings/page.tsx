"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Settings,
  Lock,
  Globe,
  Save,
  Loader2,
  Archive,
  Trash2,
  Info,
  ArrowLeft,
  Check,
} from "lucide-react";

import {
  getRepository,
  updateRepository,
  archiveRepository,
  type Repository,
} from "@/services/repository.service";

type Visibility = "PUBLIC" | "PRIVATE";

const line = "border-black/10 dark:border-white/10";
const card = `rounded-xl border ${line} bg-black/[0.02] dark:bg-white/[0.03]`;
const field =
  "w-full rounded-lg border border-black/10 bg-white px-3 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 dark:border-white/10 dark:bg-[#1c1930]";

export default function RepositorySettingsPage() {
  const params = useParams();
  const router = useRouter();
  const repositoryId = params.repositoryId as string;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    const fetchRepository = async () => {
      try {
        setLoading(true);
        setError("");

        const repository: Repository = await getRepository(repositoryId);

        setName(repository.name);
        setDescription(repository.description || "");
        setVisibility(repository.visibility);
      } catch (err) {
        console.error("Failed to load repository:", err);
        setError("Failed to load repository settings.");
      } finally {
        setLoading(false);
      }
    };

    if (repositoryId) {
      fetchRepository();
    }
  }, [repositoryId]);

  const handleArchive = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to archive this repository? It will become read-only.",
    );

    if (!confirmed) return;

    try {
      setArchiving(true);
      setError("");
      setSuccess("");

      await archiveRepository(repositoryId);

      setSuccess("Repository archived successfully.");

      router.push("/repositories");
      router.refresh();
    } catch (err: any) {
      console.error("Failed to archive repository:", err);

      setError(err.response?.data?.message || "Failed to archive repository.");
    } finally {
      setArchiving(false);
    }
  };

  const handleSave = async () => {
  if (!name.trim()) {
    setError("Repository name is required.");
    return;
  }

  try {
    setSaving(true);
    setError("");
    setSuccess("");

    await updateRepository(repositoryId, {
      name: name.trim(),
      description: description.trim(),
      visibility,
    });

    setSuccess("Repository settings updated successfully.");
  } catch (err: any) {
    console.error("Failed to update repository:", err);

    setError(
      err.response?.data?.message ||
        "Failed to update repository settings."
    );
  } finally {
    setSaving(false);
  }
};

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-12 pt-6 sm:px-6">
      {/* Back button */}
      <button
        type="button"
        onClick={() => router.back()}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-muted-foreground transition hover:border-purple-400 hover:bg-purple-50 hover:text-purple-700 dark:hover:bg-purple-500/10 dark:hover:text-purple-300 ${line}`}
      >
        <ArrowLeft size={16} />
        Back
      </button>

      {/* Header */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Settings size={16} />
          Repository Settings
        </div>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Settings
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage your repository information, visibility and access.
        </p>
      </div>

      {/* General Settings */}
      <section className={card}>
        <div className={`border-b p-5 ${line}`}>
          <h2 className="font-semibold">General</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Update your repository name and description.
          </p>
        </div>

        <div className="space-y-5 p-5">
          <div className="space-y-2">
            <label className="text-sm font-medium">Repository name</label>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My awesome repository"
              className={field}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this repository is about..."
              rows={4}
              className={`${field} resize-none`}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-purple-600 px-4 text-sm font-medium text-white shadow-sm shadow-purple-500/20 transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-purple-500 dark:hover:bg-purple-600"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save changes
            </button>
          </div>
        </div>
      </section>

      {/* Visibility */}
      <section className={card}>
        <div className={`border-b p-5 ${line}`}>
          <h2 className="font-semibold">Repository visibility</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Control who can view your repository.
          </p>
        </div>

        <div className="space-y-4 p-5">
          <button
            type="button"
            onClick={() => setVisibility("PUBLIC")}
            className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition ${
              visibility === "PUBLIC"
                ? "border-purple-500 bg-purple-50 shadow-sm shadow-purple-500/10 dark:bg-purple-500/10"
                : `${line} bg-white hover:border-purple-300 hover:bg-purple-50/50 dark:bg-[#1c1930] dark:hover:border-purple-500/50 dark:hover:bg-purple-500/5`
            }`}
          >
            <Globe
              className={`mt-1 shrink-0 ${
                visibility === "PUBLIC"
                  ? "text-purple-600 dark:text-purple-400"
                  : "text-muted-foreground"
              }`}
              size={20}
            />

            <div className="flex-1">
              <div className="font-semibold">Public</div>
              <p className="mt-1 text-sm text-muted-foreground">
                Anyone can view this repository and its public blogs.
              </p>
            </div>

            <div
              className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                visibility === "PUBLIC"
                  ? "border-purple-600 bg-purple-600 text-white dark:border-purple-400 dark:bg-purple-500"
                  : "border-black/20 dark:border-white/20"
              }`}
            >
              {visibility === "PUBLIC" && <Check size={12} />}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setVisibility("PRIVATE")}
            className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition ${
              visibility === "PRIVATE"
                ? "border-purple-500 bg-purple-50 shadow-sm shadow-purple-500/10 dark:bg-purple-500/10"
                : `${line} bg-white hover:border-purple-300 hover:bg-purple-50/50 dark:bg-[#1c1930] dark:hover:border-purple-500/50 dark:hover:bg-purple-500/5`
            }`}
          >
            <Lock
              className={`mt-1 shrink-0 ${
                visibility === "PRIVATE"
                  ? "text-purple-600 dark:text-purple-400"
                  : "text-muted-foreground"
              }`}
              size={20}
            />

            <div className="flex-1">
              <div className="font-semibold">Private</div>
              <p className="mt-1 text-sm text-muted-foreground">
                Only repository members can access this repository.
              </p>
            </div>

            <div
              className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                visibility === "PRIVATE"
                  ? "border-purple-600 bg-purple-600 text-white dark:border-purple-400 dark:bg-purple-500"
                  : "border-black/20 dark:border-white/20"
              }`}
            >
              {visibility === "PRIVATE" && <Check size={12} />}
            </div>
          </button>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-purple-600 px-4 text-sm font-medium text-white shadow-sm shadow-purple-500/20 transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-purple-500 dark:hover:bg-purple-600"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save visibility
            </button>
          </div>
        </div>
      </section>

      {/* Repository Information */}
      <section className={card}>
        <div className={`border-b p-5 ${line}`}>
          <h2 className="font-semibold">Repository information</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Details about this repository.
          </p>
        </div>

        <div className="space-y-4 p-5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Repository ID</span>
            <span className="max-w-[60%] truncate rounded-md bg-black/5 px-2 py-1 font-mono text-xs dark:bg-white/5">
              {repositoryId}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Visibility</span>
            <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
              {visibility}
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-black/[0.03] p-3 text-muted-foreground dark:bg-white/[0.04]">
            <Info size={16} className="shrink-0" />
            <span>Owner and member information will appear here.</span>
          </div>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="overflow-hidden rounded-xl border border-red-500/30 bg-red-500/[0.02]">
        <div className="border-b border-red-500/20 p-5">
          <h2 className="font-semibold text-red-500">Danger Zone</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Actions that can permanently affect your repository.
          </p>
        </div>

        <div className="divide-y divide-red-500/20">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-medium">Archive repository</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Archive this repository to make it read-only.
              </p>
            </div>

            <button
              type="button"
              onClick={handleArchive}
              disabled={archiving}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-500 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {archiving ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Archive size={15} />
              )}

              {archiving ? "Archiving..." : "Archive"}
            </button>
          </div>

          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-medium">Delete repository</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Permanently delete this repository and its data.
              </p>
            </div>

            <button
              disabled
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-500/40 px-3 py-2 text-sm text-red-500 opacity-50"
            >
              <Trash2 size={15} />
              Delete
            </button>
          </div>
        </div>
      </section>

      {/* Feedback */}
      {error && (
        <p className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-600 dark:text-emerald-400">
          {success}
        </p>
      )}
    </div>
  );
}
