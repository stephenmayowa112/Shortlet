"use client";

import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Save, X, Eye, EyeOff } from "lucide-react";
import { GlassCard, GlassButton } from "@/components/ui/GlassCard";
import type { FAQ, FAQCategory } from "@/lib/types";

export function FAQManagement() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState<Partial<FAQ>>({});

  useEffect(() => {
    fetchFAQs();
  }, []);

  const fetchFAQs = async () => {
    try {
      const res = await fetch("/api/admin/faqs", {
        headers: { "x-admin-role": "super_admin" },
      });
      const data = await res.json();
      if (data.faqs) {
        setFaqs(data.faqs);
      }
    } catch (err) {
      console.error("Failed to fetch FAQs:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const res = await fetch("/api/admin/faqs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-role": "super_admin",
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        await fetchFAQs();
        setCreating(false);
        setFormData({});
      } else {
        const error = await res.json();
        alert(error.error || "Failed to create FAQ");
      }
    } catch (err) {
      console.error("Failed to create FAQ:", err);
      alert("Failed to create FAQ");
    }
  };

  const handleUpdate = async (faqId: string) => {
    try {
      const res = await fetch("/api/admin/faqs", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-role": "super_admin",
        },
        body: JSON.stringify({ faqId, ...formData }),
      });

      if (res.ok) {
        await fetchFAQs();
        setEditing(null);
        setFormData({});
      } else {
        const error = await res.json();
        alert(error.error || "Failed to update FAQ");
      }
    } catch (err) {
      console.error("Failed to update FAQ:", err);
      alert("Failed to update FAQ");
    }
  };

  const handleDelete = async (faqId: string) => {
    if (!confirm("Delete this FAQ?")) return;

    try {
      const res = await fetch(`/api/admin/faqs?faqId=${faqId}`, {
        method: "DELETE",
        headers: { "x-admin-role": "super_admin" },
      });

      if (res.ok) {
        await fetchFAQs();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to delete FAQ");
      }
    } catch (err) {
      console.error("Failed to delete FAQ:", err);
      alert("Failed to delete FAQ");
    }
  };

  const toggleActive = async (faq: FAQ) => {
    try {
      const res = await fetch("/api/admin/faqs", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-role": "super_admin",
        },
        body: JSON.stringify({ faqId: faq.faqId, active: !faq.active }),
      });

      if (res.ok) {
        await fetchFAQs();
      }
    } catch (err) {
      console.error("Failed to toggle FAQ status:", err);
    }
  };

  const startEdit = (faq: FAQ) => {
    setEditing(faq.faqId);
    setFormData({
      category: faq.category,
      question: faq.question,
      answer: faq.answer,
      sortOrder: faq.sortOrder,
      active: faq.active,
    });
  };

  const cancelEdit = () => {
    setEditing(null);
    setCreating(false);
    setFormData({});
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <p className="text-stone-600">Loading FAQs...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#111318]">FAQ Management</h2>
          <p className="text-sm text-stone-600 mt-1">{faqs.length} total FAQs</p>
        </div>
        <GlassButton
          variant="primary"
          onClick={() => {
            setCreating(true);
            setFormData({ category: "clients", active: true, sortOrder: 0 });
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add FAQ
        </GlassButton>
      </div>

      {/* Create Form */}
      {creating && (
        <GlassCard variant="3d" className="p-6">
          <h3 className="font-semibold text-lg mb-4 text-[#111318]">Create New FAQ</h3>
          <FAQForm
            formData={formData}
            onChange={setFormData}
            onSave={handleCreate}
            onCancel={cancelEdit}
          />
        </GlassCard>
      )}

      {/* FAQ List */}
      <div className="space-y-3">
        {["clients", "agents_hosts", "general"].map((cat) => {
          const categoryFAQs = faqs.filter((f) => f.category === cat);
          if (categoryFAQs.length === 0) return null;

          return (
            <div key={cat}>
              <h3 className="text-sm font-semibold text-stone-600 uppercase tracking-wide mb-2">
                {cat === "clients" ? "For Clients" : cat === "agents_hosts" ? "For Agents/Hosts" : "General"}
              </h3>
              {categoryFAQs.map((faq) => (
                <GlassCard key={faq.faqId} variant="widget" className="p-4 mb-2">
                  {editing === faq.faqId ? (
                    <FAQForm
                      formData={formData}
                      onChange={setFormData}
                      onSave={() => handleUpdate(faq.faqId)}
                      onCancel={cancelEdit}
                    />
                  ) : (
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-[#111318]">{faq.question}</span>
                            {!faq.active && (
                              <span className="text-xs px-2 py-0.5 bg-stone-500 text-white rounded">
                                Hidden
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-stone-600 whitespace-pre-wrap">{faq.answer}</p>
                          <p className="text-xs text-stone-500 mt-2">Sort: {faq.sortOrder}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => toggleActive(faq)}
                            className="p-2 hover:bg-stone-100 rounded text-[#111318]"
                            title={faq.active ? "Hide" : "Show"}
                          >
                            {faq.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => startEdit(faq)}
                            className="p-2 hover:bg-stone-100 rounded text-[#111318]"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(faq.faqId)}
                            className="p-2 hover:bg-red-100 rounded text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </GlassCard>
              ))}
            </div>
          );
        })}
      </div>

      {faqs.length === 0 && !creating && (
        <GlassCard variant="widget" className="p-12 text-center">
          <p className="text-stone-600">No FAQs yet. Create one to get started.</p>
        </GlassCard>
      )}
    </div>
  );
}

interface FAQFormProps {
  formData: Partial<FAQ>;
  onChange: (data: Partial<FAQ>) => void;
  onSave: () => void;
  onCancel: () => void;
}

function FAQForm({ formData, onChange, onSave, onCancel }: FAQFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1 text-[#111318]">Category</label>
        <select
          value={formData.category || "clients"}
          onChange={(e) => onChange({ ...formData, category: e.target.value as FAQCategory })}
          className="w-full px-3 py-2 bg-white border-2 border-stone-300 rounded-lg text-[#111318] focus:border-[#9A6B32] focus:ring-2 focus:ring-[#9A6B32]/20 focus:outline-none"
        >
          <option value="clients">For Clients</option>
          <option value="agents_hosts">For Agents/Hosts</option>
          <option value="general">General</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1 text-[#111318]">Question</label>
        <input
          type="text"
          value={formData.question || ""}
          onChange={(e) => onChange({ ...formData, question: e.target.value })}
          placeholder="Enter question (5-500 characters)"
          maxLength={500}
          className="w-full px-3 py-2 bg-white border-2 border-stone-300 rounded-lg text-[#111318] placeholder:text-stone-400 focus:border-[#9A6B32] focus:ring-2 focus:ring-[#9A6B32]/20 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1 text-[#111318]">Answer</label>
        <textarea
          value={formData.answer || ""}
          onChange={(e) => onChange({ ...formData, answer: e.target.value })}
          placeholder="Enter answer (5-2000 characters)"
          maxLength={2000}
          rows={4}
          className="w-full px-3 py-2 bg-white border-2 border-stone-300 rounded-lg text-[#111318] placeholder:text-stone-400 resize-none focus:border-[#9A6B32] focus:ring-2 focus:ring-[#9A6B32]/20 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1 text-[#111318]">Sort Order</label>
          <input
            type="number"
            value={formData.sortOrder || 0}
            onChange={(e) => onChange({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
            className="w-full px-3 py-2 bg-white border-2 border-stone-300 rounded-lg text-[#111318] focus:border-[#9A6B32] focus:ring-2 focus:ring-[#9A6B32]/20 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-[#111318]">Status</label>
          <select
            value={formData.active ? "active" : "hidden"}
            onChange={(e) => onChange({ ...formData, active: e.target.value === "active" })}
            className="w-full px-3 py-2 bg-white border-2 border-stone-300 rounded-lg text-[#111318] focus:border-[#9A6B32] focus:ring-2 focus:ring-[#9A6B32]/20 focus:outline-none"
          >
            <option value="active">Active (Visible)</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <GlassButton variant="primary" onClick={onSave}>
          <Save className="w-4 h-4 mr-2" />
          Save
        </GlassButton>
        <GlassButton variant="default" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancel
        </GlassButton>
      </div>
    </div>
  );
}
