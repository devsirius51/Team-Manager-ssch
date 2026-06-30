"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import {
  createCandidateProfile,
  deleteCandidateProfile,
  fetchCandidateProfile,
  fetchCandidateProfiles,
  replaceProfileExperiences,
  replaceProfileEducation,
  updateCandidateProfile,
} from "@/lib/api/candidate-profiles";
import { ApiRequestError } from "@/lib/api/client";
import {
  BenchProfileForm,
  benchProfileToForm,
  emptyBenchProfileForm,
  formRowsToExperienceInputs,
  formRowsToEducationInputs,
  formToPayload,
  type BenchProfileFormValues,
} from "@/components/bench-profiles/bench-profile-form";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/badge";
import type { CandidateProfileRecord, ProfileProviderOption } from "@/types/candidate-profiles";

export default function BenchProfilesPage() {
  const [profiles, setProfiles] = useState<CandidateProfileRecord[]>([]);
  const [providers, setProviders] = useState<ProfileProviderOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<BenchProfileFormValues | null>(null);
  const [editing, setEditing] = useState<CandidateProfileRecord | null>(null);
  const [editForm, setEditForm] = useState<BenchProfileFormValues | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const showSuccess = (message: string) => {
    setSuccess(message);
    window.setTimeout(() => setSuccess(null), 4000);
  };

  const loadProfiles = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await fetchCandidateProfiles();
      setProfiles(data.profiles);
      setProviders(data.providers);
      setAddForm((current) => current ?? emptyBenchProfileForm(data.providers));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to load profiles");
      if (!options?.silent) {
        setProfiles([]);
      }
    } finally {
      if (!options?.silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const openAddForm = () => {
    setAddForm(emptyBenchProfileForm(providers));
    setShowAddForm(true);
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!addForm?.displayName.trim() || !addForm.title.trim()) {
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await createCandidateProfile(formToPayload(addForm, { forCreate: true }));
      await replaceProfileExperiences(
        created.profile.id,
        formRowsToExperienceInputs(addForm.experiences),
      );
      await replaceProfileEducation(
        created.profile.id,
        formRowsToEducationInputs(addForm.education),
      );
      setShowAddForm(false);
      showSuccess("Profile created.");
      await loadProfiles({ silent: true });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to create profile");
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = async (profile: CandidateProfileRecord) => {
    setEditing(profile);
    setEditForm(benchProfileToForm(profile));
    setLoadingEdit(true);
    setError(null);
    try {
      const data = await fetchCandidateProfile(profile.id);
      setEditForm(benchProfileToForm(data.profile));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to load profile");
      setEditing(null);
      setEditForm(null);
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || !editForm) return;

    setSubmitting(true);
    setError(null);
    try {
      await updateCandidateProfile(editing.id, formToPayload(editForm));
      await replaceProfileExperiences(
        editing.id,
        formRowsToExperienceInputs(editForm.experiences),
      );
      await replaceProfileEducation(
        editing.id,
        formRowsToEducationInputs(editForm.education),
      );
      setEditing(null);
      setEditForm(null);
      showSuccess("Profile updated.");
      await loadProfiles({ silent: true });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to update profile");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (profile: CandidateProfileRecord) => {
    const confirmed = window.confirm(
      `Delete ${profile.displayName}? This cannot be undone. Profiles with application history must be archived instead.`,
    );
    if (!confirmed) return;

    setDeletingId(profile.id);
    setError(null);
    try {
      await deleteCandidateProfile(profile.id);
      setProfiles((current) => current.filter((row) => row.id !== profile.id));
      showSuccess("Profile deleted.");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to delete profile");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Bench profiles"
        description="Engineer profiles bidders use when applying to jobs. Assign profiles to bidders from Assignments."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/assignments">
              <Button variant="secondary" size="sm">
                Assign to bidders
              </Button>
            </Link>
            <Button size="sm" onClick={openAddForm}>
              <Plus className="mr-1 h-4 w-4" />
              Add profile
            </Button>
          </div>
        }
      />

      {error ? (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mb-4 text-sm text-emerald-700 dark:text-emerald-400" role="status">
          {success}
        </p>
      ) : null}

      {providers.length === 0 && !loading ? (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          Add a <strong>Profile provider</strong> member before creating bench profiles.
        </p>
      ) : null}

      {showAddForm && addForm ? (
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-content">New bench profile</h3>
              <p className="text-sm text-content-muted">
                This profile appears in the job pool once assigned to a bidder.
              </p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={(event) => void handleCreate(event)} className="space-y-4">
              <BenchProfileForm
                values={addForm}
                providers={providers}
                onChange={setAddForm}
                idPrefix="add"
                variant="create"
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Creating…" : "Create profile"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {loading ? (
        <p className="text-sm text-content-muted">Loading profiles…</p>
      ) : (
        <Card>
          <CardContent className="p-0">
            <DataTable>
              <Table>
                <thead>
                  <tr>
                    <Th>Name</Th>
                    <Th>Title</Th>
                    <Th>Provider</Th>
                    <Th>Skills</Th>
                    <Th>Status</Th>
                    <Th className="w-[120px]"></Th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.length === 0 ? (
                    <tr>
                      <Td colSpan={6} className="py-10 text-center text-sm text-content-muted">
                        No bench profiles yet.
                      </Td>
                    </tr>
                  ) : (
                    profiles.map((profile) => (
                      <tr key={profile.id} className="hover:bg-surface-muted">
                        <Td className="font-medium text-content">{profile.displayName}</Td>
                        <Td className="max-w-[200px] text-sm">{profile.title}</Td>
                        <Td className="text-sm text-content-muted">{profile.providerName}</Td>
                        <Td className="max-w-[220px] truncate text-xs text-content-muted">
                          {profile.skills.join(", ") || "—"}
                        </Td>
                        <Td>
                          <StatusBadge status={profile.status} />
                        </Td>
                        <Td>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={() => openEdit(profile)}
                              aria-label={`Edit ${profile.displayName}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400"
                              disabled={deletingId === profile.id}
                              onClick={() => void handleDelete(profile)}
                              aria-label={`Delete ${profile.displayName}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </DataTable>
          </CardContent>
        </Card>
      )}

      {editing && editForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label="Close edit dialog"
            onClick={() => {
              setEditing(null);
              setEditForm(null);
            }}
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-border bg-surface-elevated p-6 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-content">Edit {editing.displayName}</h2>
                <p className="text-sm text-content-muted">Update bench profile details.</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setEditForm(null);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={(event) => void handleUpdate(event)} className="space-y-4">
              {loadingEdit ? (
                <p className="text-sm text-content-muted">Loading profile…</p>
              ) : (
                <BenchProfileForm
                  values={editForm}
                  providers={providers}
                  onChange={setEditForm}
                  idPrefix="edit"
                  variant="edit"
                />
              )}
              <div className="flex gap-2">
                <Button type="submit" disabled={submitting || loadingEdit}>
                  {submitting ? "Saving…" : "Save changes"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setEditing(null);
                    setEditForm(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
