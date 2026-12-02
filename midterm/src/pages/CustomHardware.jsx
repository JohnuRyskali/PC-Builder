import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../context/useAuth';
import { AddHardwareForm } from '../components/AddHardwareForm';
import {
  deleteCustomHardware,
  updateCustomHardware,
} from '../store/customHardwareSlice';
import { loadUserData } from '../services/userData';

export default function CustomHardware() {
  const { currentUser } = useAuth();
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const status = useSelector((state) => (
    currentUser ? state.customHardware.byUser[currentUser.uid] : null
  ));

  const loadItems = async () => {
    if (!currentUser) return;
    setLoading(true);
    setError('');
    try {
      const data = await loadUserData(currentUser.uid);
      setItems(data.customComponents || []);
    } catch (loadError) {
      setError(loadError.message || 'Failed to load custom hardware.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    let ignore = false;
    loadUserData(currentUser.uid)
      .then((data) => {
        if (!ignore) setItems(data.customComponents || []);
      })
      .catch((loadError) => {
        if (!ignore) setError(loadError.message || 'Failed to load custom hardware.');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [currentUser]);

  const handleUpdate = async (item) => {
    const saved = await dispatch(updateCustomHardware({
      item: { ...editing, ...item, id: editing.id },
      userId: currentUser.uid,
    })).unwrap();
    setEditing(null);
    setItems((previous) => previous.map((entry) => (
      String(entry.id) === String(saved.item.id) ? saved.item : entry
    )));
  };

  const handleDelete = async () => {
    if (!deleteCandidate) return;

    setIsDeleting(true);
    setDeleteError('');
    try {
      await dispatch(deleteCustomHardware({
        itemId: deleteCandidate.id,
        userId: currentUser.uid,
      })).unwrap();
      setItems((previous) => previous.filter(
        (item) => String(item.id) !== String(deleteCandidate.id),
      ));
      setDeleteCandidate(null);
    } catch (deleteFailure) {
      setDeleteError(deleteFailure.message || 'Failed to delete custom hardware.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <div style={{ color: '#fff', padding: '40px', textAlign: 'center' }}>Loading custom hardware...</div>;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px', color: '#fff' }}>
      <h1>Custom Hardware Management</h1>
      {(error || status?.error) && <p role="alert" style={{ color: '#f87171' }}>{error || status.error}</p>}
      {error && (
        <button type="button" onClick={loadItems} style={{ marginBottom: '12px', padding: '8px 12px', cursor: 'pointer' }}>
          Retry
        </button>
      )}
      {status?.status === 'loading' && <p role="status">Saving changes...</p>}
      {items.length === 0 ? (
        <p style={{ color: '#aaa' }}>No custom hardware has been created yet.</p>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {items.map((item) => (
            <article key={item.id} style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', padding: '16px' }}>
              <h2 style={{ marginTop: 0 }}>{item.name}</h2>
              <p>{item.category} - ${item.price}</p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => setEditing(item)} style={{ padding: '8px 12px', cursor: 'pointer' }}>Edit</button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError('');
                    setDeleteCandidate(item);
                  }}
                  style={{ padding: '8px 12px', background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer' }}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && (
        <AddHardwareForm
          initialItem={editing}
          onClose={() => setEditing(null)}
          onAdd={handleUpdate}
        />
      )}
      {deleteCandidate && (
        <div className="confirmation-backdrop">
          <section
            className="confirmation-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
          >
            <h2 id="delete-dialog-title">Delete custom hardware?</h2>
            <p id="delete-dialog-description">
              This will permanently remove <strong>{deleteCandidate.name}</strong> from your account.
            </p>
            {deleteError && <p className="confirmation-error" role="alert">{deleteError}</p>}
            <div className="confirmation-actions">
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="confirmation-delete"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
