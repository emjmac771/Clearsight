"use client";

import { useState, useRef, useCallback } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/layout/page-header";
import { formatCurrency, formatMonth } from "@/lib/format";
import { getCategoryLabel } from "@/lib/categories";
import { Upload, FileText, X, Trash2 } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";

export default function DocumentsPage() {
  const properties = useStore((s) => s.properties);
  const documents = useStore((s) => s.documents);
  const addDocument = useStore((s) => s.addDocument);
  const deleteDocument = useStore((s) => s.deleteDocument);
  const loadDocuments = useStore((s) => s.loadDocuments);

  const [filterProperty, setFilterProperty] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Upload form state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPropertyId, setUploadPropertyId] = useState("");
  const [uploadMonth, setUploadMonth] = useState("");
  const [uploadCategory, setUploadCategory] = useState("");
  const [uploadSupplier, setUploadSupplier] = useState("");
  const [uploadDescription, setUploadDescription] = useState("");
  const [uploadAmountPence, setUploadAmountPence] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = filterProperty
    ? documents.filter((d) => d.property_id === filterProperty)
    : documents;

  const propertyMap = new Map(properties.map((p) => [p.id, p.nickname || p.name]));

  const handleFileSelect = useCallback((file: File) => {
    setUploadFile(file);
    setShowUpload(true);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const fileName = `${Date.now()}_${uploadFile.name}`;
    const filePath = `uploads/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(filePath, uploadFile);

    if (uploadError) {
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage
      .from("documents")
      .getPublicUrl(filePath);

    await addDocument({
      property_id: uploadPropertyId || null,
      month: uploadMonth,
      category: uploadCategory,
      supplier: uploadSupplier,
      description: uploadDescription,
      amount_pence: uploadAmountPence || null,
      file_url: urlData.publicUrl || filePath,
      file_name: uploadFile.name,
      file_type: uploadFile.type,
      file_size_bytes: uploadFile.size,
      linked_transaction_id: null,
    });

    // Reset
    setUploadFile(null);
    setShowUpload(false);
    setUploadPropertyId("");
    setUploadMonth("");
    setUploadCategory("");
    setUploadSupplier("");
    setUploadDescription("");
    setUploadAmountPence(0);
    setUploading(false);
    loadDocuments();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Delete this document?")) {
      deleteDocument(id);
    }
  };

  return (
    <>
      <PageHeader title="Document Vault" />

      {/* Filter */}
      <div className="flex gap-3 mb-6">
        <select
          value={filterProperty}
          onChange={(e) => setFilterProperty(e.target.value)}
          className="px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
        >
          <option value="">All Properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>{p.nickname || p.name}</option>
          ))}
        </select>
      </div>

      {/* Upload zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className="cs-card p-8 mb-6 border-2 border-dashed border-border hover:border-accent/40 cursor-pointer transition-colors text-center"
      >
        <Upload size={24} className="mx-auto mb-2 text-text-muted" />
        <p className="text-text-secondary text-[15px]">
          Drop files here or click to browse
        </p>
        <p className="text-text-muted text-sm mt-1">
          PDF, JPG, PNG up to 10MB
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileSelect(file);
          }}
        />
      </div>

      {/* Upload modal */}
      {showUpload && uploadFile && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-surface rounded-lg p-6 max-w-md w-full mx-4 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="cs-subheading">Upload Document</h3>
              <button
                onClick={() => { setShowUpload(false); setUploadFile(null); }}
                className="text-text-muted hover:text-text-primary"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-sm text-text-secondary mb-4 truncate">
              {uploadFile.name}
            </p>

            <div className="space-y-4">
              <div>
                <label className="cs-label block mb-1">Property</label>
                <select
                  value={uploadPropertyId}
                  onChange={(e) => setUploadPropertyId(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                >
                  <option value="">Select property</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>{p.nickname || p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="cs-label block mb-1">Month</label>
                <input
                  type="month"
                  value={uploadMonth}
                  onChange={(e) => setUploadMonth(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                />
              </div>
              <div>
                <label className="cs-label block mb-1">Category</label>
                <input
                  type="text"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  placeholder="e.g. Service Charge, Invoice"
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                />
              </div>
              <div>
                <label className="cs-label block mb-1">Supplier</label>
                <input
                  type="text"
                  value={uploadSupplier}
                  onChange={(e) => setUploadSupplier(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                />
              </div>
              <div>
                <label className="cs-label block mb-1">Description</label>
                <input
                  type="text"
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowUpload(false); setUploadFile(null); }}
                className="px-4 py-2 rounded text-sm text-text-secondary border border-border hover:bg-surface-elevated"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="px-4 py-2 rounded text-sm font-medium bg-accent text-white hover:bg-accent/90 disabled:opacity-50"
              >
                {uploading ? "Uploading..." : "Upload"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document list */}
      {filtered.length === 0 ? (
        <div className="cs-card p-8 text-center">
          <p className="text-text-muted text-[15px]">No documents uploaded yet.</p>
        </div>
      ) : (
        <div className="cs-card overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border bg-surface-elevated">
                <th className="cs-label px-4 py-3 font-medium text-xs">File</th>
                <th className="cs-label px-4 py-3 font-medium text-xs">Property</th>
                <th className="cs-label px-4 py-3 font-medium text-xs">Month</th>
                <th className="cs-label px-4 py-3 font-medium text-xs">Category</th>
                <th className="cs-label px-4 py-3 font-medium text-xs">Supplier</th>
                <th className="cs-label px-4 py-3 font-medium text-xs text-right">Amount</th>
                <th className="px-4 py-3 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc) => (
                <tr
                  key={doc.id}
                  className="border-b border-border last:border-0 hover:bg-surface-elevated/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FileText size={16} className="text-text-muted shrink-0" />
                      <span className="text-[14px] text-text-primary truncate max-w-[200px]">
                        {doc.file_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[14px] text-text-secondary">
                    {propertyMap.get(doc.property_id || "") || "-"}
                  </td>
                  <td className="px-4 py-3 text-[14px] text-text-secondary">
                    {doc.month ? formatMonth(doc.month) : "-"}
                  </td>
                  <td className="px-4 py-3 text-[14px] text-text-secondary">
                    {doc.category || "-"}
                  </td>
                  <td className="px-4 py-3 text-[14px] text-text-secondary">
                    {doc.supplier || "-"}
                  </td>
                  <td className="px-4 py-3 text-[14px] text-right tabular-nums">
                    {doc.amount_pence ? formatCurrency(doc.amount_pence) : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-1 text-text-muted hover:text-destructive transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
