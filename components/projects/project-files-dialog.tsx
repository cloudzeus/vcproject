"use client";

import { useState, useEffect } from "react";
import {
  Loader2,
  Plus,
  Trash2,
  FileText,
  FileImage,
  FileArchive,
  File,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ProjectListItem, ProjectFileItem } from "@/lib/actions/projects";
import {
  getProjectFiles,
  addProjectFiles,
  deleteProjectFile,
} from "@/lib/actions/projects";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectListItem;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileIcon({ mime }: { mime: string | null }) {
  if (mime?.startsWith("image/")) return <FileImage className="size-4 text-blue-500" />;
  if (mime?.includes("pdf")) return <FileText className="size-4 text-red-500" />;
  if (mime?.includes("zip") || mime?.includes("archive") || mime?.includes("rar"))
    return <FileArchive className="size-4 text-amber-500" />;
  return <File className="size-4 text-muted-foreground" />;
}

export function ProjectFilesDialog({ open, onOpenChange, project }: Props) {
  const [files, setFiles] = useState<ProjectFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLoading(true);
      setError(null);
      getProjectFiles(project.id).then((list) => {
        setFiles(list);
        setLoading(false);
      });
    }
  }, [open, project.id]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploading(true);
    setError(null);

    const uploadForm = new FormData();
    uploadForm.set("folder", `projects/${project.id}`);
    for (let i = 0; i < fileList.length; i++) {
      uploadForm.append("files", fileList[i]);
    }

    try {
      const res = await fetch("/api/upload-files", {
        method: "POST",
        body: uploadForm,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError((body.error as string) || "Upload failed");
        setUploading(false);
        return;
      }

      const json = (await res.json()) as {
        files: { name: string; url: string; size: number; mimeType: string }[];
        errors?: string[];
      };

      if (json.errors?.length) {
        setError(`Some uploads failed: ${json.errors.join(", ")}`);
      }

      if (json.files.length > 0) {
        const result = await addProjectFiles(project.id, json.files);
        if (!result.ok) {
          setError(result.error);
        } else {
          const updated = await getProjectFiles(project.id);
          setFiles(updated);
        }
      }
    } catch {
      setError("Upload failed");
    }

    setUploading(false);
    e.target.value = "";
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this file?")) return;
    const result = await deleteProjectFile(id);
    if (result.ok) {
      setFiles((prev) => prev.filter((f) => f.id !== id));
    } else {
      setError(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Files — {project.name}</DialogTitle>
          <DialogDescription>
            Upload and manage project files.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Label className="cursor-pointer">
                <span className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  {uploading ? "Uploading..." : "Upload files"}
                </span>
                <input
                  type="file"
                  multiple
                  className="sr-only"
                  disabled={uploading}
                  onChange={handleUpload}
                />
              </Label>
            </div>

            {error && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>Name</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="w-[100px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {files.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-20 text-center text-muted-foreground">
                        No files yet. Upload files for this project.
                      </TableCell>
                    </TableRow>
                  ) : (
                    files.map((file) => (
                      <TableRow key={file.id}>
                        <TableCell>
                          <FileIcon mime={file.mimeType} />
                        </TableCell>
                        <TableCell className="font-medium max-w-[250px] truncate">
                          {file.name}
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {formatSize(file.size)}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {new Date(file.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
                              title="Download"
                            >
                              <Download className="size-3.5" />
                            </a>
                            <button
                              type="button"
                              className="flex size-7 items-center justify-center rounded-md text-destructive hover:bg-destructive/10"
                              onClick={() => handleDelete(file.id)}
                              title="Delete"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
