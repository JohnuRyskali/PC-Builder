import { Link, useNavigate } from 'react-router-dom';
import { HardwareCard } from '../components/HardwareCard';
import { BuildSummary } from '../components/BuildSummary';
import { FilterBar } from '../components/FilterBar';
import { AddHardwareForm } from '../components/AddHardwareForm';
import { useItemsList } from '../hooks/useItemsList';

export function ItemsList() {
  const {
    currentPage,
    setCurrentPage,
    isAddFormOpen,
    setIsAddFormOpen,
    currentUser,
    loading,
    error,
    isBuildLoading,
    components,
    hasComponents,
    isCached,
    build,
    buildError,
    canUndoBuild,
    canRedoBuild,
    isBuildSaving,
    customHardwareStatus,
    customHardwareError,
    searchQuery,
    selectedCategory,
    selectedBrand,
    selectedSocket,
    selectedRamType,
    maxPrice,
    pageSize,
    sortBy,
    totalPages,
    handleGoToSummary,
    handleSearchChange,
    handleSelectedCategoryChange,
    handleSelectedBrandChange,
    handleSelectedSocketChange,
    handleSelectedRamTypeChange,
    handleMaxPriceChange,
    handlePageSizeChange,
    handleSortChange,
    handleAddToBuild,
    handleRemoveFromBuild,
    handleClearBuild,
    handleUndoBuild,
    handleRedoBuild,
    handleAddNewComponent,
    retryBuildLoad,
    retryCatalogLoad,
  } = useItemsList();
  const navigate = useNavigate();

  if (loading) return <div style={{ color: '#fff', padding: '40px', textAlign: 'center' }}>Loading hardware catalog...</div>;

  if (isBuildLoading) {
    if (buildError) {
      return (
        <div style={{ color: '#f87171', padding: '40px', textAlign: 'center' }}>
          <p role="alert">{buildError}</p>
          <button
            onClick={retryBuildLoad}
            style={{ padding: '8px 16px', marginTop: '12px', cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      );
    }

    return <div style={{ color: '#fff', padding: '40px', textAlign: 'center' }}>Loading your saved build...</div>;
  }

  if (error) {
    return (
      <div style={{ color: '#f87171', padding: '40px', textAlign: 'center' }}>
        <p>{error}</p>
        <button onClick={retryCatalogLoad} style={{ padding: '8px 16px', marginTop: '12px', cursor: 'pointer' }}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1280px', margin: '0 auto', color: '#fff' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', lineHeight: '1.2' }}>
          PC Part Picker & Compatibility Checker
        </h1>
        
        <div className="catalog-actions" style={{ display: 'flex', gap: '10px' }}>
          <button onClick={handleGoToSummary} style={{ padding: '10px 18px', backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            📥 Export Build (.txt)
          </button>

          <button onClick={() => currentUser ? setIsAddFormOpen(true) : navigate('/login')} style={{ padding: '10px 18px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            + Add Custom Hardware
          </button>
        </div>
      </div>

      {!currentUser && (
        <p style={{ color: '#9ca3af', marginTop: 0 }}>
          <Link to="/login" style={{ color: '#60a5fa' }}>Sign in</Link> to sync your build and custom hardware across devices.
        </p>
      )}
      {isCached && (
        <p className="cached-data-notice" role="status">
          Showing the saved public catalog. Custom hardware and Firebase data require a connection.
        </p>
      )}
      {buildError && <p role="alert" style={{ color: '#f87171' }}>{buildError}</p>}
      {!isAddFormOpen && customHardwareError && (
        <p role="alert" style={{ color: '#f87171' }}>{customHardwareError}</p>
      )}
      {!isAddFormOpen && customHardwareStatus?.status === 'fulfilled' && (
        <p role="status">Custom hardware saved to your account.</p>
      )}

      <BuildSummary
        build={build}
        onRemove={handleRemoveFromBuild}
        onClear={handleClearBuild}
        onUndo={handleUndoBuild}
        onRedo={handleRedoBuild}
        canUndo={canUndoBuild}
        canRedo={canRedoBuild}
        isSaving={isBuildSaving}
      />
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        selectedCategory={selectedCategory}
        onCategoryChange={handleSelectedCategoryChange}
        selectedBrand={selectedBrand}
        onBrandChange={handleSelectedBrandChange}
        selectedSocket={selectedSocket}
        onSocketChange={handleSelectedSocketChange}
        selectedRamType={selectedRamType}
        onRamTypeChange={handleSelectedRamTypeChange}
        maxPrice={maxPrice}
        onMaxPriceChange={handleMaxPriceChange}
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        sortBy={sortBy}
        onSortChange={handleSortChange}
      />

      {!hasComponents ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#888' }}>
          No components found matching your criteria.
        </div>
      ) : (
        <div className="hardware-grid">
          {components.map((item) => (
            <HardwareCard
              key={item.id}
              item={item}
              onAddToBuild={handleAddToBuild}
              disabled={isBuildSaving}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '32px' }}>
          <button disabled={currentPage === 1} onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))} style={{ padding: '8px 16px', backgroundColor: currentPage === 1 ? '#333' : '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}>
            Previous
          </button>
          <span style={{ fontSize: '14px', color: '#aaa' }}>
            Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
          </span>
          <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))} style={{ padding: '8px 16px', backgroundColor: currentPage === totalPages ? '#333' : '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}>
            Next
          </button>
        </div>
      )}

      {isAddFormOpen && <AddHardwareForm onClose={() => setIsAddFormOpen(false)} onAdd={handleAddNewComponent} />}
    </div>
  );
}

export default ItemsList;