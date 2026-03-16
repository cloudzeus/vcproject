"use client";

import { useState, useEffect } from "react";
import { Loader2, MapPin } from "lucide-react";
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
import type { ProjectListItem, ProjectTemplateItem } from "@/lib/actions/projects";
import type { ContactListItem } from "@/lib/actions/contacts";
import type { UserListItem } from "@/lib/actions/users";
import { createProject, updateProject } from "@/lib/actions/projects";
import { COUNTRIES, DEFAULT_COUNTRY } from "@/lib/countries";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectListItem | null;
  customers: ContactListItem[];
  users: UserListItem[];
  templates: ProjectTemplateItem[];
  onSuccess: () => void;
};

function toInputDate(d: Date | null | undefined): string {
  if (!d) return "";
  return new Date(d).toISOString().split("T")[0];
}

const STATUSES = [
  { value: "assigned", label: "Assigned" },
  { value: "started", label: "Started" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  customers,
  users,
  templates,
  onSuccess,
}: Props) {
  const [isPending, setPending] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    startDate: "",
    endDate: "",
    status: "assigned",
    completion: "0",
    address: "",
    zip: "",
    city: "",
    country: DEFAULT_COUNTRY as string,
    lat: "",
    lng: "",
    customerId: "",
    assignedToId: "",
    assigneeId: "",
    templateId: "",
    saveAsTemplate: false,
    templateName: "",
    templateDescription: "",
  });

  const isEdit = !!project;

  useEffect(() => {
    if (open && project) {
      setForm({
        name: project.name,
        description: project.description ?? "",
        startDate: toInputDate(project.startDate),
        endDate: toInputDate(project.endDate),
        status: project.status,
        completion: String(project.completion),
        address: project.address ?? "",
        zip: project.zip ?? "",
        city: project.city ?? "",
        country: project.country ?? DEFAULT_COUNTRY,
        lat: project.lat != null ? String(project.lat) : "",
        lng: project.lng != null ? String(project.lng) : "",
        customerId: project.customerId ?? "",
        assignedToId: project.assignedToId ?? "",
        assigneeId: project.assigneeId ?? "",
        templateId: "",
        saveAsTemplate: false,
        templateName: `${project.name} Template`,
        templateDescription: project.description ?? "",
      });
    } else if (open && !project) {
      setForm({
        name: "",
        description: "",
        startDate: new Date().toISOString().split("T")[0],
        endDate: "",
        status: "assigned",
        completion: "0",
        address: "",
        zip: "",
        city: "",
        country: DEFAULT_COUNTRY,
        lat: "",
        lng: "",
        customerId: "",
        assignedToId: "",
        assigneeId: "",
        templateId: "",
        saveAsTemplate: false,
        templateName: "",
        templateDescription: "",
      });
    }
    if (!open) setError(null);
  }, [open, project]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    const formData = new FormData();
    formData.set("name", form.name);
    formData.set("description", form.description);
    formData.set("startDate", form.startDate);
    formData.set("endDate", form.endDate);
    formData.set("status", form.status);
    formData.set("completion", form.completion);
    formData.set("address", form.address);
    formData.set("zip", form.zip);
    formData.set("city", form.city);
    formData.set("country", form.country);
    if (form.lat) formData.set("lat", form.lat);
    if (form.lng) formData.set("lng", form.lng);
    formData.set("customerId", form.customerId);
    formData.set("assignedToId", form.assignedToId);
    formData.set("assigneeId", form.assigneeId);
    formData.set("templateId", form.templateId);
    formData.set("saveAsTemplate", String(form.saveAsTemplate));
    if (form.saveAsTemplate) {
      formData.set("templateName", form.templateName);
      formData.set("templateDescription", form.templateDescription);
    }

    const result = isEdit
      ? await updateProject(project!.id, formData)
      : await createProject(formData);

    setPending(false);
    if (result.ok) onSuccess();
    else setError(result.error);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update project details." : "Create a new project."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="grid gap-2">
            <Label htmlFor="proj-name">Name</Label>
            <Input
              id="proj-name"
              value={form.name}
              onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
              required
              placeholder="Project name"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="proj-desc">Description</Label>
            <Textarea
              id="proj-desc"
              value={form.description}
              onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
              rows={3}
              placeholder="Project description..."
            />
          </div>

          {!isEdit && (
            <div className="grid gap-2">
              <Label htmlFor="proj-template">Project Template</Label>
              <Select
                id="proj-template"
                value={form.templateId}
                onValueChange={(v) => setForm((s) => ({ ...s, templateId: v }))}
              >
                <option value="">No template</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name} ({template.taskCount} tasks)
                  </option>
                ))}
              </Select>
              <p className="text-xs text-muted-foreground">
                Choosing a template will copy its tasks into this new project.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="proj-start">Start Date</Label>
              <Input
                id="proj-start"
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((s) => ({ ...s, startDate: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="proj-end">End Date</Label>
              <Input
                id="proj-end"
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((s) => ({ ...s, endDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="proj-status">Status</Label>
              <Select
                id="proj-status"
                value={form.status}
                onValueChange={(v) => setForm((s) => ({ ...s, status: v }))}
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="proj-completion">
                Completion ({form.completion}%)
              </Label>
              <input
                id="proj-completion"
                type="range"
                min="0"
                max="100"
                step="5"
                value={form.completion}
                onChange={(e) => setForm((s) => ({ ...s, completion: e.target.value }))}
                className="mt-2 w-full accent-primary"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="proj-customer">Customer</Label>
            <Select
              id="proj-customer"
              value={form.customerId}
              onValueChange={(v) => setForm((s) => ({ ...s, customerId: v }))}
            >
              <option value="">No customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="proj-assigned">Assigned To</Label>
              <Select
                id="proj-assigned"
                value={form.assignedToId}
                onValueChange={(v) => setForm((s) => ({ ...s, assignedToId: v }))}
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name || u.email}</option>
                ))}
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="proj-assignee">Assignee</Label>
              <Select
                id="proj-assignee"
                value={form.assigneeId}
                onValueChange={(v) => setForm((s) => ({ ...s, assigneeId: v }))}
              >
                <option value="">None</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name || u.email}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Location</p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={geocoding || !form.address.trim()}
                onClick={async () => {
                  const fullAddr = [form.address, form.zip, form.city, form.country].filter(Boolean).join(", ");
                  if (!fullAddr.trim()) return;
                  setGeocoding(true);
                  try {
                    const res = await fetch("/api/geocode", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ address: fullAddr }),
                    });
                    if (res.ok) {
                      const { lat, lng } = await res.json();
                      setForm((s) => ({ ...s, lat: String(lat), lng: String(lng) }));
                    }
                  } catch {}
                  setGeocoding(false);
                }}
              >
                {geocoding ? <Loader2 className="size-3 animate-spin" /> : <MapPin className="size-3" />}
                Geocode
              </Button>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="proj-address">Address</Label>
              <Input
                id="proj-address"
                value={form.address}
                onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
                placeholder="Street address"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="proj-zip">ZIP</Label>
                <Input
                  id="proj-zip"
                  value={form.zip}
                  onChange={(e) => setForm((s) => ({ ...s, zip: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="proj-city">City</Label>
                <Input
                  id="proj-city"
                  value={form.city}
                  onChange={(e) => setForm((s) => ({ ...s, city: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="proj-country">Country</Label>
                <Select
                  id="proj-country"
                  value={form.country}
                  onValueChange={(v) => setForm((s) => ({ ...s, country: v }))}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
            </div>
            {form.lat && form.lng && (
              <div className="overflow-hidden rounded-lg border border-border">
                <iframe
                  title="Project location"
                  width="100%"
                  height="200"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://www.google.com/maps?q=${form.lat},${form.lng}&z=15&output=embed`}
                />
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-border p-3">
            <div className="grid gap-2">
              <Label htmlFor="proj-save-template">Save this project as template?</Label>
              <Select
                id="proj-save-template"
                value={form.saveAsTemplate ? "yes" : "no"}
                onValueChange={(v) =>
                  setForm((s) => ({
                    ...s,
                    saveAsTemplate: v === "yes",
                    templateName:
                      v === "yes" && !s.templateName
                        ? `${s.name || "Project"} Template`
                        : s.templateName,
                  }))
                }
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </Select>
            </div>
            {form.saveAsTemplate && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="proj-template-name">Template Name</Label>
                  <Input
                    id="proj-template-name"
                    value={form.templateName}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, templateName: e.target.value }))
                    }
                    placeholder="Template name"
                    required={form.saveAsTemplate}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="proj-template-description">Template Description</Label>
                  <Textarea
                    id="proj-template-description"
                    value={form.templateDescription}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        templateDescription: e.target.value,
                      }))
                    }
                    rows={2}
                    placeholder="Describe this template..."
                  />
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
