import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Organization } from '../types/index';
import VerificationCard from '../components/VerificationCard';
import '../styles/VerificationList.css';

interface VerificationListProps {
  onLogout: () => void;
}

export default function VerificationList({ onLogout }: VerificationListProps) {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOrganizations();
  }, []);

  const fetchOrganizations = async () => {
    try {
      const { data, error } = await supabase
        .from('org')
        .select('*');

      if (error) throw error;

      setOrganizations(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ein Fehler ist aufgetreten');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onLogout();
  };

  if (loading) return <div className="loading">Laden...</div>;

  return (
    <div className="verification-container">
      <div className="verification-header">
        <h1>Organisationen Verifizierung</h1>
        <button className="logout-button" onClick={handleLogout}>
          Abmelden
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="pending-count">
        {organizations.filter(org => org.status !== 'verified').length} Organisation(en) ausstehend
      </div>

      <div className="verification-grid">
        {organizations.map((org) => (
          <VerificationCard
            key={org.id}
            organization={org}
            onStatusChange={(id, newStatus) => {
              const updated = organizations.map(o =>
                o.id === id ? { ...o, status: newStatus } : o
              );
              // Sort: unverified first, verified last
              const sorted = updated.sort((a, b) => {
                if (a.status === 'verified' && b.status !== 'verified') return 1;
                if (a.status !== 'verified' && b.status === 'verified') return -1;
                return 0;
              });
              setOrganizations(sorted);
            }}
          />
        ))}
      </div>
    </div>
  );
}
