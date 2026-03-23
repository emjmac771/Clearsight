"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { TransactionForm } from "@/components/transaction-form";

function NewTransactionContent() {
  const searchParams = useSearchParams();
  const defaultPropertyId = searchParams.get("property") || undefined;

  return (
    <>
      <PageHeader
        title="Add Transaction"
        backHref="/transactions"
        backLabel="Back to Ledger"
      />
      <TransactionForm defaultPropertyId={defaultPropertyId} />
    </>
  );
}

export default function NewTransactionPage() {
  return (
    <Suspense>
      <NewTransactionContent />
    </Suspense>
  );
}
