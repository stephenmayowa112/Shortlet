'use client';

import React, { useEffect, useState } from 'react';
import { UserCheck, Download, ExternalLink } from 'lucide-react';
import { GlassCard, GlassButton, GlassInput } from '@/components/ui/GlassCard';
import { getSupabaseClient } from '@/lib/supabase/client';

interface PartnerApplication {
  id: string;
  user_id: string;
  legal_name: string;
  business_type: string;
  phone_number: string;
  id_document_path: string;
  bank_name: string;
  account_number: string;
  account_name: string;
  verification_status: 'pending' | 'approved' | 'rejected';
  notes: string | null;
  created_at: string;
  user_email?: string;
}

export function PartnerApplicationsQueue() {
  const [applications, setApplications] = useState<PartnerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const supabase = getSupabaseClient();
      
      const { data, error } = await supabase
        .from('partner_profiles')
        .select(`
          id,
          user_id,
          legal_name,
          business_type,
          phone_number,
          id_document_path,
          bank_name,
          account_number,
          account_name,
          verification_status,
          notes,
          created_at,
          users!inner(email)
        `)
        .in('verification_status', ['pending', 'approved', 'rejected'])
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to fetch applications:', error);
        return;
      }

      const applicationsWithEmail = data.map(app => ({
        ...app,
        user_email: (app.users as any)?.email || 'Unknown'
      }));

      setApplications(applicationsWithEmail);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (applicationId: string, action: 'approved' | 'rejected') => {
    setProcessing(applicationId);
    
    try {
      const response = await fetch('/api/admin/partner/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId,
          action,
          notes: decisionNotes[applicationId] || null
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to process application');
      }

      // Refresh applications
      await fetchApplications();
      
      // Clear notes
      setDecisionNotes(prev => {
        const updated = { ...prev };
        delete updated[applicationId];
        return updated;
      });

    } catch (error) {
      console.error('Decision error:', error);
      alert(error instanceof Error ? error.message : 'Failed to process application');
    } finally {
      setProcessing(null);
    }
  };

  const getDocumentUrl = async (path: string) => {
    try {
      const supabase = getSupabaseClient();
      const { data } = await supabase.storage
        .from('documents')
        .createSignedUrl(path, 3600); // 1 hour expiry
      
      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank');
      }
    } catch (error) {
      console.error('Failed to get document URL:', error);
      alert('Failed to open document');
    }
  };

  const pendingApplications = applications.filter(app => app.verification_status === 'pending');
  const reviewedApplications = applications.filter(app => app.verification_status !== 'pending');

  if (loading) {
    return (
      <div className="space-y-3">
        <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#9A6B32]" />
          Partner Applications (Loading...)
        </h4>
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <GlassCard key={i} variant="widget" className="p-5 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-3"></div>
              <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </GlassCard>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pending Applications */}
      <div className="space-y-3">
        <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#9A6B32]" />
          Partner Applications - Pending ({pendingApplications.length})
        </h4>
        
        {pendingApplications.length === 0 ? (
          <GlassCard variant="widget" className="p-5 text-center text-sm text-stone-600">
            No pending applications
          </GlassCard>
        ) : (
          <div className="space-y-3">
            {pendingApplications.map(app => (
              <GlassCard key={app.id} variant="widget" className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono text-stone-500">
                      {app.user_id} · Applied: {new Date(app.created_at).toLocaleDateString()}
                    </p>
                    <h5 className="font-display font-bold text-[#111318] mt-0.5">
                      {app.legal_name}
                    </h5>
                    <p className="text-xs text-stone-600">
                      {app.user_email} · {app.phone_number}
                    </p>
                    <p className="text-xs text-stone-600 capitalize mt-1">
                      Business Type: {app.business_type.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-amber-700 capitalize">
                    Pending Review
                  </span>
                </div>

                <div className="text-xs font-mono text-stone-700 bg-[#F8F7F4] px-3 py-2 rounded-lg border border-stone-200 space-y-1">
                  <p>
                    Bank: {app.bank_name}
                  </p>
                  <p>
                    Account: {app.account_number} · {app.account_name}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <GlassButton
                    type="button"
                    onClick={() => getDocumentUrl(app.id_document_path)}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    View ID Document
                  </GlassButton>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200">
                  <GlassInput
                    type="text"
                    placeholder="Approval/Rejection notes..."
                    value={decisionNotes[app.id] || ''}
                    onChange={(e) =>
                      setDecisionNotes(prev => ({ ...prev, [app.id]: e.target.value }))
                    }
                    className="flex-1 min-w-[200px]"
                  />
                  <GlassButton
                    type="button"
                    variant="primary"
                    onClick={() => handleDecision(app.id, 'approved')}
                    disabled={processing === app.id}
                  >
                    {processing === app.id ? 'Processing...' : 'Approve'}
                  </GlassButton>
                  <button
                    type="button"
                    onClick={() => handleDecision(app.id, 'rejected')}
                    disabled={processing === app.id}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border-2 border-rose-400 text-rose-800 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      {/* Reviewed Applications */}
      {reviewedApplications.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
            Recently Reviewed ({reviewedApplications.length})
          </h4>
          <div className="space-y-3">
            {reviewedApplications.slice(0, 5).map(app => (
              <GlassCard key={app.id} variant="widget" className="p-4 space-y-2 opacity-75">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h5 className="font-display font-semibold text-sm text-[#111318]">
                      {app.legal_name}
                    </h5>
                    <p className="text-xs text-stone-600">
                      {app.user_email}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold capitalize ${
                      app.verification_status === 'approved'
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {app.verification_status}
                  </span>
                </div>
                {app.notes && (
                  <p className="text-xs text-stone-600 bg-stone-100 px-2 py-1 rounded">
                    Note: {app.notes}
                  </p>
                )}
              </GlassCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
