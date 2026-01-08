import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Organization } from '../types/index';
import '../styles/VerificationCard.css';

interface StorageFile {
  name: string;
  id: string;
}

interface VerificationCardProps {
  organization: Organization;
  onStatusChange: (id: string, newStatus: string) => void;
}

export default function VerificationCard({ organization, onStatusChange }: VerificationCardProps) {
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [filesLoading, setFilesLoading] = useState(true);

  useEffect(() => {
    loadFiles();
  }, [organization.id]);

  const loadFiles = async () => {
    setFilesLoading(true);
    const { data, error } = await supabase.storage
      .from('organization-verification')
      .list(organization.id);

    if (!error && data) {
      const filtered = data.filter(file => file.name !== '.emptyFolderPlaceholder');
      setFiles(filtered);
    }
    setFilesLoading(false);
  };

  const getDownloadUrl = (fileName: string) => {
    const { data } = supabase.storage
      .from('organization-verification')
      .getPublicUrl(`${organization.id}/${fileName}`);
    return data.publicUrl;
  };

  const updateStatus = async (newStatus: 'verified' | 'pending') => {
    setLoading(true);
    const { error } = await supabase
      .from('organization')
      .update({ status: newStatus })
      .eq('id', organization.id);

    if (!error) {
      onStatusChange(organization.id, newStatus);
    }
    setLoading(false);
  };

  return (
    <div className="org-card">
      <div className="card-header">
        <h3>{organization.name || 'Unbenannt'}</h3>
        <span className={`status-badge ${organization.status === 'verified' ? 'verified' : 'pending'}`}>
          {organization.status === 'verified' ? 'Verifiziert' : 'Nicht verifiziert'}
        </span>
      </div>

      <div className="card-details">
        <p>{organization.street} {organization.house_number}</p>
        <p>{organization.postal_code} {organization.city}</p>
        <p>{organization.country}</p>
      </div>

      <div className="card-files">
        <h4>Dokumente</h4>
        {filesLoading ? (
          <p className="files-loading">Laden...</p>
        ) : files.length === 0 ? (
          <p className="no-files">Keine Dokumente vorhanden</p>
        ) : (
          <ul className="file-list">
            {files.map((file) => (
              <li key={file.id}>
                <a
                  href={getDownloadUrl(file.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="file-link"
                >
                  {file.name}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card-actions">
        <button
          className="btn-accept"
          onClick={() => updateStatus('verified')}
          disabled={loading || organization.status === 'verified'}
        >
          Annehmen
        </button>
        <button
          className="btn-reject"
          onClick={() => updateStatus('pending')}
          disabled={loading || organization.status === 'pending'}
        >
          Ablehnen
        </button>
      </div>
    </div>
  );
}
