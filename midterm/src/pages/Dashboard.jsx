import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { fetchCatalog } from '../store/catalogSlice';
import {
  selectCatalogError,
  selectCatalogItems,
  selectCatalogIsCached,
  selectCatalogStatus,
  selectDashboardStats,
} from '../store/selectors';

export function Dashboard() {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const { currentUser } = useAuth();
  const userId = currentUser?.uid || null;
  const scope = userId || 'guest';
  const dispatch = useDispatch();
  const catalogStatus = useSelector((state) => selectCatalogStatus(state, scope));
  const catalogError = useSelector((state) => selectCatalogError(state, scope));
  const catalogItems = useSelector((state) => selectCatalogItems(state, scope));
  const isCached = useSelector((state) => selectCatalogIsCached(state, scope));
  const stats = useSelector((state) => selectDashboardStats(
    state,
    scope,
    selectedCategoryFilter,
  ));
  const loading = catalogStatus === 'idle'
    || (catalogStatus === 'loading' && catalogItems.length === 0 && !catalogError);

  useEffect(() => {
    dispatch(fetchCatalog({ userId }));
  }, [dispatch, userId]);

  if (loading) {
    return <div style={{ color: '#fff', padding: '40px', textAlign: 'center' }}>Loading dashboard analytics...</div>;
  }

  if (catalogError && catalogItems.length === 0) {
    return (
      <div style={{ color: '#f87171', padding: '40px', textAlign: 'center' }}>
        <p role="alert">{catalogError}</p>
        <button type="button" onClick={() => dispatch(fetchCatalog({ userId, force: true }))}>
          Retry
        </button>
      </div>
    );
  }

  const {
    total,
    averagePrice,
    averageTdp,
    maxPriceItem,
    categoryBreakdown,
    tdpBreakdown,
  } = stats;

  return (
    <div style={{ padding: '24px', maxWidth: '1280px', margin: '0 auto', color: '#fff' }}>
      {isCached && (
        <p className="cached-data-notice" role="status">
          Dashboard statistics use the saved public catalog.
        </p>
      )}
      {catalogError && <p role="alert" className="cached-data-notice">{catalogError}</p>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '28px', margin: 0 }}>System Dashboard & Analytics</h1>
          <p style={{ color: '#9ca3af', margin: '4px 0 0 0' }}>Overview of hardware statistics, breakdowns, and metrics.</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '14px', color: '#d1d5db' }}>Filter Stats By:</label>
          <select
            value={selectedCategoryFilter}
            onChange={(event) => setSelectedCategoryFilter(event.target.value)}
            style={{ padding: '8px 12px', backgroundColor: '#1f2937', color: '#fff', border: '1px solid #374151', borderRadius: '6px' }}
          >
            <option value="All">All Categories</option>
            <option value="CPU">CPU</option>
            <option value="Motherboard">Motherboard</option>
            <option value="Memory">Memory</option>
            <option value="Video Card">Video Card</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <div style={{ backgroundColor: '#1f2937', padding: '20px', borderRadius: '8px', border: '1px solid #374151' }}>
          <p style={{ color: '#9ca3af', margin: '0 0 8px 0', fontSize: '14px' }}>Total Items (Filtered)</p>
          <h2 style={{ fontSize: '32px', margin: 0, color: '#60a5fa' }}>{total}</h2>
        </div>
        <div style={{ backgroundColor: '#1f2937', padding: '20px', borderRadius: '8px', border: '1px solid #374151' }}>
          <p style={{ color: '#9ca3af', margin: '0 0 8px 0', fontSize: '14px' }}>Average Price</p>
          <h2 style={{ fontSize: '32px', margin: 0, color: '#34d399' }}>${averagePrice}</h2>
        </div>
        <div style={{ backgroundColor: '#1f2937', padding: '20px', borderRadius: '8px', border: '1px solid #374151' }}>
          <p style={{ color: '#9ca3af', margin: '0 0 8px 0', fontSize: '14px' }}>Average TDP / Power</p>
          <h2 style={{ fontSize: '32px', margin: 0, color: '#f472b6' }}>{averageTdp}W</h2>
        </div>
        <div style={{ backgroundColor: '#1f2937', padding: '20px', borderRadius: '8px', border: '1px solid #374151' }}>
          <p style={{ color: '#9ca3af', margin: '0 0 8px 0', fontSize: '14px' }}>Most Expensive Item</p>
          <h3 style={{ fontSize: '16px', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {maxPriceItem ? maxPriceItem.name : 'N/A'}
          </h3>
          {maxPriceItem && (
            <Link to={`/items/${maxPriceItem.id}`} style={{ fontSize: '12px', color: '#60a5fa', textDecoration: 'underline', display: 'inline-block', marginTop: '6px' }}>
              View Details →
            </Link>
          )}
        </div>
      </div>

      <div className="dashboard-breakdowns">
        <div style={{ backgroundColor: '#1f2937', padding: '20px', borderRadius: '8px', border: '1px solid #374151' }}>
          <h3 style={{ fontSize: '18px', marginTop: 0, marginBottom: '16px', borderBottom: '1px solid #374151', paddingBottom: '8px' }}>
            Breakdown 1: Items by Category (Total Catalog)
          </h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {Object.entries(categoryBreakdown).map(([category, count]) => (
              <li key={category} style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#111827', padding: '10px 14px', borderRadius: '6px' }}>
                <span style={{ color: '#d1d5db' }}>{category}</span>
                <span style={{ fontWeight: 'bold', color: '#60a5fa' }}>{count} items</span>
              </li>
            ))}
          </ul>
        </div>

        <div style={{ backgroundColor: '#1f2937', padding: '20px', borderRadius: '8px', border: '1px solid #374151' }}>
          <h3 style={{ fontSize: '18px', marginTop: 0, marginBottom: '16px', borderBottom: '1px solid #374151', paddingBottom: '8px' }}>
            Breakdown 2: Power Consumption (TDP Tiers)
          </h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {Object.entries(tdpBreakdown).map(([tier, count]) => (
              <li key={tier} style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#111827', padding: '10px 14px', borderRadius: '6px' }}>
                <span style={{ color: '#d1d5db' }}>{tier}</span>
                <span style={{ fontWeight: 'bold', color: '#34d399' }}>{count} items</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div style={{ marginTop: '32px', textAlign: 'center' }}>
        <Link to="/items" style={{ padding: '12px 24px', backgroundColor: '#2563eb', color: '#fff', textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', display: 'inline-block' }}>
          Go to Hardware Catalog →
        </Link>
      </div>
    </div>
  );
}

export default Dashboard;
