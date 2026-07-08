"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreateInstallmentPlan } from "@/components/admin-dashboard/InstallmentPlan";

export function InstallmentPlanAdmin({ invoiceId, total }: { invoiceId: string; total: number }) {
  const [showForm, setShowForm] = useState(false);
  const router = useRouter();

  if (!showForm) {
    return (
      <div className="mb-8">
        <button onClick={() => setShowForm(true)} className="btn-glass">
          Create Payment Plan
        </button>
      </div>
    );
  }

  return (
    <CreateInstallmentPlan
      invoiceId={invoiceId}
      total={total}
      onCreated={() => {
        setShowForm(false);
        router.refresh();
      }}
    />
  );
}
