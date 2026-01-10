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

const isImage = (fileName: string) => {
  const ext = fileName.toLowerCase().split('.').pop();
  return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '');
};

const isPdf = (fileName: string) => {
  return fileName.toLowerCase().endsWith('.pdf');
};

export default function VerificationCard({ organization, onStatusChange }: VerificationCardProps) {
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [filesLoading, setFilesLoading] = useState(true);
  const [previewFile, setPreviewFile] = useState<string | null>(null);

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
          <div className="file-preview-grid">
            {files.map((file) => {
              const url = getDownloadUrl(file.name);
              return (
                <div key={file.id} className="file-preview-item">
                  {isImage(file.name) ? (
                    <img
                      src={url}
                      alt={file.name}
                      className="file-thumbnail"
                      onClick={() => setPreviewFile(url)}
                    />
                  ) : isPdf(file.name) ? (
                    <div
                      className="file-pdf-preview"
                      onClick={() => setPreviewFile(url)}
                    >
                      <span className="pdf-icon">PDF</span>
                      <span className="file-name">{file.name}</span>
                    </div>
                  ) : (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="file-link"
                    >
                      {file.name}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {previewFile && (
        <div className="preview-modal" onClick={() => setPreviewFile(null)}>
          <div className="preview-content" onClick={(e) => e.stopPropagation()}>
            <button className="preview-close" onClick={() => setPreviewFile(null)}>×</button>
            {previewFile.toLowerCase().endsWith('.pdf') ? (
              <iframe src={previewFile} title="PDF Preview" className="preview-iframe" />
            ) : (
              <img src={previewFile} alt="Preview" className="preview-image" />
            )}
          </div>
        </div>
      )}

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
