"use client";

import { Shield, Building2, Hash, Calendar, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function LicenseDialog({ open, onOpenChange }: Props) {
  const buyerName = process.env.NEXT_PUBLIC_BUYER_NAME ?? "—";
  const buyerVat = process.env.NEXT_PUBLIC_BUYER_VAT ?? "—";
  const serial = process.env.NEXT_PUBLIC_BUYER_SERIAL ?? "—";
  const activationDate = process.env.NEXT_PUBLIC_BUYER_ACTIVATION_DATE ?? "—";
  const sellerName = process.env.NEXT_PUBLIC_SELLER_NAME ?? "—";
  const sellerVat = process.env.NEXT_PUBLIC_SELLER_VAT ?? "—";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="size-5 text-primary" />
            Software License
          </DialogTitle>
          <DialogDescription>
            License information and terms of use
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-[hsl(211,36%,25%)] p-4 text-white">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider opacity-60">Licensed To</p>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-0 text-[10px]">Active</Badge>
            </div>
            <p className="mt-2 text-lg font-bold">{buyerName}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <Building2 className="size-3.5 opacity-50" />
                <div>
                  <p className="text-[10px] opacity-50">VAT Number</p>
                  <p className="text-xs font-medium">{buyerVat}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Hash className="size-3.5 opacity-50" />
                <div>
                  <p className="text-[10px] opacity-50">Serial Number</p>
                  <p className="text-xs font-mono font-medium">{serial}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="size-3.5 opacity-50" />
                <div>
                  <p className="text-[10px] opacity-50">Activation Date</p>
                  <p className="text-xs font-medium">{activationDate}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Software Provider</p>
            <p className="mt-1 text-sm font-semibold">{sellerName}</p>
            <p className="text-xs text-muted-foreground">VAT: {sellerVat}</p>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-muted-foreground" />
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Terms of Use</p>
            </div>
            <div className="max-h-[180px] overflow-y-auto rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground leading-relaxed space-y-2">
              <p>
                <strong className="text-foreground">1. License Grant.</strong> {sellerName} grants the licensee ({buyerName}) a non-exclusive, non-transferable license to use this software for internal business operations only.
              </p>
              <p>
                <strong className="text-foreground">2. Restrictions.</strong> The licensee may not copy, modify, distribute, sell, sublicense, or reverse-engineer the software. The software may not be used by any entity other than the licensee identified above.
              </p>
              <p>
                <strong className="text-foreground">3. Ownership.</strong> All intellectual property rights in the software remain the exclusive property of {sellerName}. This license does not transfer ownership.
              </p>
              <p>
                <strong className="text-foreground">4. Data.</strong> The licensee is responsible for maintaining backups of all data. The provider is not liable for data loss.
              </p>
              <p>
                <strong className="text-foreground">5. Support.</strong> Technical support is provided as per the separate support agreement. The provider will make reasonable efforts to resolve issues in a timely manner.
              </p>
              <p>
                <strong className="text-foreground">6. Warranty.</strong> The software is provided &ldquo;as is&rdquo; without warranty of any kind. The provider disclaims all warranties, express or implied, including merchantability and fitness for a particular purpose.
              </p>
              <p>
                <strong className="text-foreground">7. Liability.</strong> In no event shall {sellerName} be liable for any indirect, incidental, special, or consequential damages arising from the use of this software.
              </p>
              <p>
                <strong className="text-foreground">8. Termination.</strong> This license may be terminated if the licensee breaches any terms. Upon termination, the licensee must cease all use and delete all copies.
              </p>
              <p>
                <strong className="text-foreground">9. Governing Law.</strong> This agreement is governed by the laws of the Hellenic Republic (Greece).
              </p>
            </div>
          </div>

          <p className="text-center text-[10px] text-muted-foreground">
            © {new Date().getFullYear()} {sellerName}. All rights reserved.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
