import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useDebounce } from './useDebounce';
import {
  changeBuild,
  loadBuild,
  redoBuildChange,
  undoBuildChange,
} from '../store/buildSlice';
import { fetchCatalog } from '../store/catalogSlice';
import { addCustomHardware } from '../store/customHardwareSlice';
import {
  selectCatalogItems,
  selectBuildForOwner,
  selectCatalogError,
  selectCatalogIsCached,
  selectCatalogNeedsRefresh,
  selectCatalogStatus,
  selectCatalogMeta,
} from '../store/selectors';

export function useItemsList() {
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const userId = currentUser?.uid || null;
  const scope = userId || 'guest';
  const searchQuery = searchParams.get('search') || '';
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const selectedCategory = searchParams.get('category') || 'All';
  const selectedBrand = searchParams.get('brand') || 'All';
  const selectedSocket = searchParams.get('socket') || 'All';
  const selectedRamType = searchParams.get('ramType') || 'All';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sortBy = searchParams.get('sort') || 'name-asc';
  const currentPageParam = Math.max(1, Number(searchParams.get('page')) || 1);
  const PAGE_SIZE = Math.max(1, Math.min(100, Number(searchParams.get('pageSize')) || 12));
  const currentPage = currentPageParam;
  const catalogStatus = useSelector((state) => selectCatalogStatus(state, scope));
  const catalogError = useSelector((state) => selectCatalogError(state, scope));
  const isCached = useSelector((state) => selectCatalogIsCached(state, scope));
  const needsCatalogRefresh = useSelector((state) => selectCatalogNeedsRefresh(state, scope));
  const buildData = useSelector((state) => selectBuildForOwner(state, scope));
  const customHardwareStatus = useSelector((state) => (
    userId ? state.customHardware.byUser[userId] || null : null
  ));
  const catalogMeta = useSelector((state) => selectCatalogMeta(state, scope));
  const components = useSelector((state) => selectCatalogItems(state, scope));
  const build = buildData.build;
  const buildError = buildData.saveError || buildData.loadError || '';
  const loading = catalogStatus === 'idle'
    || (catalogStatus === 'loading' && components.length === 0 && !catalogError);
  const error = catalogError;
  const totalPages = Math.max(1, Math.ceil(catalogMeta.total / PAGE_SIZE));
  const isBuildLoading = Boolean(userId && buildData.loadStatus !== 'fulfilled'
    && !buildData.loadError);
  const isBuildSaving = buildData.saveStatus === 'loading';

  const queryParams = useMemo(() => new URLSearchParams({
    search: debouncedSearchQuery,
    category: selectedCategory,
    brand: selectedBrand,
    socket: selectedSocket,
    ramType: selectedRamType,
    maxPrice,
    sort: sortBy,
    page: String(currentPageParam),
    pageSize: String(PAGE_SIZE),
  }).toString(), [
    debouncedSearchQuery,
    selectedCategory,
    selectedBrand,
    selectedSocket,
    selectedRamType,
    maxPrice,
    sortBy,
    currentPageParam,
    PAGE_SIZE,
  ]);

  useEffect(() => {
    dispatch(fetchCatalog({ userId, queryParams }));
  }, [dispatch, userId, queryParams]);

  useEffect(() => {
    if (needsCatalogRefresh && catalogStatus !== 'loading') {
      dispatch(fetchCatalog({ userId, queryParams, force: true }));
    }
  }, [catalogStatus, dispatch, needsCatalogRefresh, queryParams, userId]);

  useEffect(() => {
    dispatch(loadBuild({ userId }));
  }, [dispatch, userId]);

  useEffect(() => {
    const handleNetworkChange = () => {
      dispatch(fetchCatalog({ userId, queryParams, force: true }));
      dispatch(loadBuild({ userId, force: true }));
    };
    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleNetworkChange);
    return () => {
      window.removeEventListener('online', handleNetworkChange);
      window.removeEventListener('offline', handleNetworkChange);
    };
  }, [dispatch, queryParams, userId]);

  const updateSearchParam = (key, value, defaultValue) => {
    setSearchParams((previous) => {
      if (value && value !== defaultValue) previous.set(key, value);
      else previous.delete(key);
      previous.delete('page');
      return previous;
    });
  };

  const handleSearchChange = (query) => {
    setSearchParams((previous) => {
      if (query) previous.set('search', query);
      else previous.delete('search');
      previous.delete('page');
      return previous;
    });
  };
  const setCurrentPage = (updater) => {
    const nextPage = typeof updater === 'function' ? updater(currentPage) : updater;
    setSearchParams((previous) => {
      if (nextPage <= 1) previous.delete('page');
      else previous.set('page', String(nextPage));
      return previous;
    });
  };
  const handleSelectedCategoryChange = (category) => updateSearchParam('category', category, 'All');
  const handleSelectedBrandChange = (brand) => updateSearchParam('brand', brand, 'All');
  const handleSelectedSocketChange = (socket) => updateSearchParam('socket', socket, 'All');
  const handleSelectedRamTypeChange = (ramType) => updateSearchParam('ramType', ramType, 'All');
  const handleMaxPriceChange = (price) => updateSearchParam('maxPrice', price, '');
  const handlePageSizeChange = (size) => {
    setSearchParams((previous) => {
      previous.set('pageSize', String(size));
      previous.delete('page');
      return previous;
    });
  };
  const handleSortChange = (sort) => updateSearchParam('sort', sort, 'name-asc');

  const handleGoToSummary = () => {
    const hasItems = Object.values(build).some((item) => item !== null);
    if (!hasItems) {
      alert('Your build is empty. Select components first.');
      return;
    }
    navigate('/summary', { state: { build, owner: userId } });
  };

  const handleAddToBuild = useCallback((item) => {
    if (!item?.category || (userId && buildData.loadStatus !== 'fulfilled')) return;
    dispatch(changeBuild({ userId, change: { type: 'add', item } }));
  }, [buildData.loadStatus, dispatch, userId]);

  const handleRemoveFromBuild = (category) => {
    dispatch(changeBuild({ userId, change: { type: 'remove', category } }));
  };

  const handleClearBuild = () => {
    dispatch(changeBuild({ userId, change: { type: 'clear' } }));
  };

  const handleUndoBuild = () => dispatch(undoBuildChange(userId));
  const handleRedoBuild = () => dispatch(redoBuildChange(userId));

  const handleAddNewComponent = async (item) => {
    await dispatch(addCustomHardware({ item, userId })).unwrap();
    dispatch(fetchCatalog({ userId, force: true }));
  };

  return {
    currentPage,
    setCurrentPage,
    isAddFormOpen,
    setIsAddFormOpen,
    userId,
    currentUser,
    loading,
    error,
    components,
    hasComponents: components.length > 0,
    isCached,
    build,
    buildError,
    canUndoBuild: Boolean(buildData.past?.length),
    canRedoBuild: Boolean(buildData.future?.length),
    isBuildSaving,
    customHardwareStatus,
    customHardwareError: customHardwareStatus?.error || '',
    searchQuery,
    selectedCategory,
    selectedBrand,
    selectedSocket,
    selectedRamType,
    maxPrice,
    pageSize: PAGE_SIZE,
    sortBy,
    totalPages,
    isBuildLoading,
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
    retryBuildLoad: () => dispatch(loadBuild({ userId, force: true })),
    retryCatalogLoad: () => dispatch(fetchCatalog({ userId, queryParams, force: true })),
  };
}
