"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Settings,
  Lock,
  Globe,
  AlertTriangle,
  Save,
  Loader2,
  Archive,
  Trash2,
  Info,
} from "lucide-react";

type Visibility = "PUBLIC" | "PRIVATE";

import {
  getRepository,
  updateRepository,
  type Repository,
} from "@/services/repository.service";

export default function RepositorySettingsPage() {
  const params = useParams();
  const repositoryId = params.repositoryId as string;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
        err.response?.data?.message || "Failed to update repository settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin" size={24} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      {/* Header */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Settings size={16} />
          Repository Settings
        </div>

        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Manage your repository information, visibility and access.
        </p>
      </div>

      {/* General Settings */}
      <section className="rounded-xl border bg-card">
        <div className="border-b p-5">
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
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this repository is about..."
              rows={4}
              className="w-full resize-none rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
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
      <section className="rounded-xl border bg-card">
        <div className="border-b p-5">
          <h2 className="font-semibold">Repository visibility</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Control who can view your repository.
          </p>
        </div>

        <div className="space-y-4 p-5">
          <button
            type="button"
            onClick={() => setVisibility("PUBLIC")}
            className={`flex w-full items-start gap-4 rounded-lg border p-4 text-left transition ${
              visibility === "PUBLIC"
                ? "border-primary bg-primary/5"
                : "hover:bg-muted/50"
            }`}
          >
            <Globe className="mt-1 shrink-0" size={20} />

            <div className="flex-1">
              <div className="font-medium">Public</div>
              <p className="mt-1 text-sm text-muted-foreground">
                Anyone can view this repository and its public blogs.
              </p>
            </div>

            <input
              type="radio"
              checked={visibility === "PUBLIC"}
              readOnly
              className="mt-1 accent-primary"
            />
          </button>

          <button
            type="button"
            onClick={() => setVisibility("PRIVATE")}
            className={`flex w-full items-start gap-4 rounded-lg border p-4 text-left transition ${
              visibility === "PRIVATE"
                ? "border-primary bg-primary/5"
                : "hover:bg-muted/50"
            }`}
          >
            <Lock className="mt-1 shrink-0" size={20} />

            <div className="flex-1">
              <div className="font-medium">Private</div>
              <p className="mt-1 text-sm text-muted-foreground">
                Only repository members can access this repository.
              </p>
            </div>

            <input
              type="radio"
              checked={visibility === "PRIVATE"}
              readOnly
              className="mt-1 accent-primary"
            />
          </button>

          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              Save visibility
            </button>
          </div>
        </div>
      </section>

      {/* Repository Information */}
      <section className="rounded-xl border bg-card">
        <div className="border-b p-5">
          <h2 className="font-semibold">Repository information</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Details about this repository.
          </p>
        </div>

        <div className="space-y-4 p-5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Repository ID</span>
            <span className="max-w-[60%] truncate font-mono text-xs">
              {repositoryId}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Visibility</span>
            <span className="font-medium">{visibility}</span>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-muted-foreground">
            <Info size={16} />
            <span>Owner and member information will appear here.</span>
          </div>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="overflow-hidden rounded-xl border border-red-500/30">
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
              disabled
              className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm opacity-50"
            >
              <Archive size={15} />
              Archive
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
      {error && <p className="text-sm text-red-500">{error}</p>}

      {success && <p className="text-sm text-green-600">{success}</p>}
    </div>
  );
}
