import React from 'react';
import { CheckCircle2, Clock, XCircle, AlertCircle, HelpCircle } from 'lucide-react';

export default function StatusBadge({ status, size = 'md' }) {
  const normStatus = (status || 'unreviewed').toLowerCase();

  const getIcon = () => {
    switch (normStatus) {
      case 'verified':
        return <CheckCircle2 size={size === 'sm' ? 12 : 14} />;
      case 'pending':
      case 'under_review':
        return <Clock size={size === 'sm' ? 12 : 14} />;
      case 'rejected':
        return <XCircle size={size === 'sm' ? 12 : 14} />;
      case 'info_requested':
        return <AlertCircle size={size === 'sm' ? 12 : 14} />;
      default:
        return <HelpCircle size={size === 'sm' ? 12 : 14} />;
    }
  };

  const getLabel = () => {
    switch (normStatus) {
      case 'verified':
        return 'Verified';
      case 'pending':
        return 'Pending Review';
      case 'under_review':
        return 'Under Review';
      case 'rejected':
        return 'Rejected';
      case 'info_requested':
        return 'Info Requested';
      default:
        return 'Unreviewed';
    }
  };

  return (
    <span className={`status-badge ${normStatus}`}>
      {getIcon()}
      <span>{getLabel()}</span>
    </span>
  );
}
