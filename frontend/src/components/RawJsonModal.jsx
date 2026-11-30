import React, { useState } from 'react';
import { X, Copy, Check, Terminal, Code2 } from 'lucide-react';
import { useModalBackClose } from '../utils/useModalBackClose';

export default function RawJsonModal({ transaction, data, isOpen, onClose }) {
  const [copied, setCopied] = useState(false);

  useModalBackClose(isOpen, onClose);

  const tx = transaction || data;
  if (!isOpen || !tx) return null;

  const payload = {
    meta: {
      api_version: "2026-10-30",
      enrichment_id: `spade_enr_${tx.id || '001'}`,
      processing_latency_ms: tx.authLatencyMs || 18,
      confidence_score: tx.matchScore ? tx.matchScore / 100 : 0.99,
    },
    raw_input: {
      card_acceptor_name: tx.rawDescriptor || tx.payee || tx.merchantName || "POS_TRANSACTION",
      mcc: tx.mccCode || "7399",
      settlement_currency: "USD",
      authorized_amount: Number(tx.amount || 0),
      network: tx.paymentMethod || tx.account || "Visa Contactless",
      timestamp: `${tx.date || '2026-09-30'}T14:32:00Z`
    },
    enriched_merchant: {
      spade_counterparty_id: `cp_${String(tx.id || '001').replace('spade_', '')}`,
      name: tx.merchantName || tx.payee || "Verified Merchant",
      legal_name: tx.legalName || `${tx.merchantName || tx.payee || 'Merchant'} LLC`,
      website: tx.website ? (tx.website.startsWith('http') ? tx.website : `https://${tx.website}`) : "https://mercury.com",
      phone_e164: tx.phoneNumber || tx.phone || "+1 (800) 555-0199",
      primary_category: tx.category || "General",
      sub_industry: tx.industry || "Commercial Merchant Services",
      mcc_description: tx.mcc || `${tx.mccCode || '7399'} General Business`,
      channel: tx.channel || "In-Store POS",
      location: {
        address_line: tx.address || "Manhattan, New York, NY",
        city: tx.city || "New York",
        state: tx.region || "NY",
        country: tx.country || "USA",
        coordinates: {
          latitude: tx.lat || 40.7128,
          longitude: tx.lng || -74.0060
        },
        geo_precision: "rooftop_pin"
      }
    }
  };

  const jsonString = JSON.stringify(payload, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xl animate-fade-in"
    >
      <div className="relative w-full max-w-2xl bg-[#0B180E] text-slate-100 rounded-[24px] sm:rounded-[28px] shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-white/10 bg-[#0E1F13]">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-lime-400/10 border border-lime-400/30 text-lime-400">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Normalized ISO-8583 Merchant Intelligence Payload</h3>
              <p className="text-xs text-emerald-200/60 font-mono">POST /v2/transactions/enrich &middot; 200 OK ({tx.authLatencyMs || 18}ms)</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/15 text-emerald-100 transition border border-white/10 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-lime-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy JSON'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-emerald-200/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Code Content */}
        <div className="p-5 sm:p-6 overflow-y-auto font-mono text-xs leading-relaxed text-lime-300/90 bg-[#08120A] selection:bg-lime-400/30">
          <pre>{jsonString}</pre>
        </div>
      </div>
    </div>
  );
}
