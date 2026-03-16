"use client";

import { useState, useEffect } from "react";
import { Loader2, Upload, Download, Trash2, File as FileIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { KanbanTask, TaskFileItem } from "@/lib/actions/project-tasks";
import type { UserListItem } from "@/lib/actions/users";
import {
  updateTask,
  deleteTask,
  getTaskFiles,
  addTaskFiles,
  deleteTaskFile,
} from "@/lib/actions/project-tasks";

const STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: KanbanTask | null;
  users: UserListItem[];
  onSaved: () => void;
};

export function TaskEditDialog({ open, onOpenChange, task, users, onSaved }: Props) {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startedAt, setStartedAt] = useState("");
  const [endedAt, setEndedAt] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [status, setStatus] = useState("pending");

  const [files, setFiles] = useState<TaskFileItem[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (open && task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
      setStartedAt(task.startedAt ? new Date(task.startedAt).toISOString().slice(0, 16) : "");
      setEndedAt(task.endedAt ? new Date(task.endedAt).toISOString().slice(0, 16) : "");
      setAssignedToId(task.assignedToId ?? "");
      setStatus(task.status);
      setError(null);
      setFilesLoading(true);
      getTaskFiles(task.id).then((f) => { setFiles(f); setFilesLoading(false); });
    }
  }, [open, task]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!task) return;
    setPending(true);
    setError(null);
    const res = await updateTask(task.id, {
      title,
      description,
      startedAt,
      endedAt,
      assignedToId,
      status,
    });
    setPending(false);
    if (res.ok) { onSaved(); onOpenChange(false); }
    else setError(res.error);
  }

  async function handleDelete() {
    if (!task || !confirm("Delete this task?")) return;
    await deleteTask(task.id);
    onSaved();
    onOpenChange(false);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (!task || !e.target.files?.length) return;
    setUploading(true);
    const form = new FormData();
    form.set("folder", `projects/${task.projectId}/tasks`);
    for (let i = 0; i < e.target.files.length; i++) form.append("files", e.target.files[i]);
    try {
      const res = await fetch("/api/upload-files", { method: "POST", body: form });
      if (res.ok) {
        const json = await res.json();
        if (json.files?.length) {
          await addTaskFiles(task.id, json.files);
          const f = await getTaskFiles(task.id);
          setFiles(f);
        }
      }
    } catch {}
    setUploading(false);
    e.target.value = "";
  }

  async function handleFileDelete(fileId: string) {
    await deleteTaskFile(fileId);
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  }

  if (!task) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Task</DialogTitle>
          <DialogDescription>
            {task.projectName && `Project: ${task.projectName}`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="grid gap-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
          )}
          <div className="grid gap-2">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="grid gap-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Started</Label>
              <Input type="datetime-local" value={startedAt} onChange={(e) => setStartedAt(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Ended</Label>
              <Input type="datetime-local" value={endedAt} onChange={(e) => setEndedAt(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Assigned To</Label>
              <Select value={assignedToId} onValueChange={setAssignedToId}>
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Files</p>
              <Label className="cursor-pointer">
                <span className="inline-flex items-center gap-1 rounded bg-primary px-2 py-1 text-xs font-medium text-primary-foreground hover:opacity-90">
                  {uploading ? <Loader2 className="size-3 animate-spin" /> : <Upload className="size-3" />}
                  Upload
                </span>
                <input type="file" multiple className="sr-only" disabled={uploading} onChange={handleFileUpload} />
              </Label>
            </div>
            {filesLoading ? (
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            ) : files.length === 0 ? (
              <p className="text-xs text-muted-foreground">No files attached</p>
            ) : (
              <div className="space-y-1">
                {files.map((f) => (
                  <div key={f.id} className="flex items-center gap-2 text-xs">
                    <FileIcon className="size-3 text-muted-foreground" />
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="flex-1 truncate hover:underline">{f.name}</a>
                    <a href={f.url} target="_blank" rel="noopener noreferrer"><Download className="size-3 text-muted-foreground hover:text-foreground" /></a>
                    <button type="button" onClick={() => handleFileDelete(f.id)}><Trash2 className="size-3 text-destructive" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="destructive" size="sm" onClick={handleDelete}>
              Delete task
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
