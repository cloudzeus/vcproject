"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

function Select({
  className,
  value,
  defaultValue,
  onValueChange,
  children,
  ...props
}: Omit<React.ComponentProps<"select">, "onChange"> & {
  onValueChange?: (value: string) => void;
}) {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onValueChange?.(e.target.value);
  };
  return (
    <select
      data-slot="select"
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      value={value}
      defaultValue={defaultValue}
      onChange={handleChange}
      {...props}
    >
      {children}
    </select>
  );
}

function SelectTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="select-trigger"
      className={cn("flex h-9 w-full items-center", className)}
      {...props}
    >
      {children}
    </div>
  );
}

function SelectValue({ placeholder, value }: { placeholder?: string; value?: string }) {
  return <span>{value ?? placeholder}</span>;
}

export { Select, SelectTrigger, SelectValue };
