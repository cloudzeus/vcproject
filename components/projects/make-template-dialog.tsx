"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProjectListItem } from "@/lib/actions/projects";
import { saveProjectAsTemplate } from "@/lib/actions/projects";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectListItem | null;
  onSuccess: () => void;
};

export function MakeTemplateDialog({
  open,
  onOpenChange,
  project,
  onSuccess,
}: Props) {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (open && project) {
      setName(`${project.name} Template`);
      setDescription(project.description ?? "");
      setError(null);
    }
  }, [open, project]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!project) return;
    setPending(true);
    setError(null);
    const res = await saveProjectAsTemplate(project.id, name, description);
    setPending(false);
    if (res.ok) onSuccess();
    else setError(res.error);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Make Template</DialogTitle>
          <DialogDescription>
            Save this project tasks as a reusable template.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="grid gap-2">
            <Label htmlFor="template-name">Template Name</Label>
            <Input
              id="template-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Template name"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="template-description">Template Description</Label>
            <Textarea
              id="template-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Describe this template..."
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || !project}>
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Save Template
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
