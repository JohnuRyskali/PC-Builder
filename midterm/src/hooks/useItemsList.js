import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  changeBuild,
  loadBuild,
  redoBuildChange,
  undoBuildChange,
} from '../store/buildSlice';
import { fetchCatalog } from '../store/catalogSlice';
import { addCustomHardware } from '../store/customHardwareSlice';
import {
  selectBuildForOwner,
  selectCatalogError,
  selectCatalogIsCached,
  selectCatalogNeedsRefresh,
  selectCatalogStatus,
  selectFilteredCatalog,
  selectPaginatedCatalog,
} from '../store/selectors';

const PAGE_SIZE = 12;

export function useItemsList() {
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const userId = currentUser?.uid || null;
  const scope = userId || 'guest';
  const searchQuery = searchParams.get('search') || '';
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);
  const selectedCategory = searchParams.get('category') || 'All';
  const sortBy = searchParams.get('sort') || 'name-asc';
  const catalogStatus = useSelector((state) => selectCatalogStatus(state, scope));
  const catalogError = useSelector((state) => selectCatalogError(state, scope));
  const isCached = useSelector((state) => selectCatalogIsCached(state, scope));
  const needsCatalogRefresh = useSelector((state) => selectCatalogNeedsRefresh(state, scope));
  const buildData = useSelector((state) => selectBuildForOwner(state, scope));
  const customHardwareStatus = useSelector((state) => (
    userId ? state.customHardware.byUser[userId] || null : null
  ));
  const selectorOptions = useMemo(() => ({
    searchQuery: debouncedSearchQuery,
    category: selectedCategory,
    sortBy,
    page: currentPage,
    pageSize: PAGE_SIZE,
  }), [debouncedSearchQuery, selectedCategory, sortBy, currentPage]);
  const components = useSelector((state) => (
    selectPaginatedCatalog(state, scope, selectorOptions)
  ));
  const filteredComponents = useSelector((state) => (
    selectFilteredCatalog(state, scope, selectorOptions)
  ));
  const build = buildData.build;
  const buildError = buildData.saveError || buildData.loadError || '';
  const loading = catalogStatus === 'idle'
    || (catalogStatus === 'loading' && components.length === 0 && !catalogError);
  const error = catalogError;
  const totalPages = Math.ceil(filteredComponents.length / PAGE_SIZE);
  const isBuildLoading = Boolean(userId && buildData.loadStatus !== 'fulfilled'
    && !buildData.loadError);
  const isBuildSaving = buildData.saveStatus === 'loading';

  useEffect(() => {
    dispatch(fetchCatalog({ userId }));
  }, [dispatch, userId]);

  useEffect(() => {
    if (needsCatalogRefresh && catalogStatus !== 'loading') {
      dispatch(fetchCatalog({ userId, force: true }));
    }
  }, [catalogStatus, dispatch, needsCatalogRefresh, userId]);

  useEffect(() => {
    dispatch(loadBuild({ userId }));
  }, [dispatch, userId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  useEffect(() => {
    const handleNetworkChange = () => {
      dispatch(fetchCatalog({ userId, force: true }));
      dispatch(loadBuild({ userId, force: true }));
    };
    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleNetworkChange);
    return () => {
      window.removeEventListener('online', handleNetworkChange);
      window.removeEventListener('offline', handleNetworkChange);
    };
  }, [dispatch, userId]);

  const updateSearchParam = (key, value, defaultValue) => {
    setCurrentPage(1);
    setSearchParams((previous) => {
      if (value && value !== defaultValue) previous.set(key, value);
      else previous.delete(key);
      return previous;
    });
  };

  const handleSearchChange = (query) => {
    setCurrentPage(1);
    setSearchParams((previous) => {
      if (query) previous.set('search', query);
      else previous.delete('search');
      return previous;
    });
  };
  const handleSelectedCategoryChange = (category) => updateSearchParam('category', category, 'All');
  const handleSortChange = (sort) => updateSearchParam('sort', sort, 'name-asc');

  const handleGoToSummary = () => {
    const hasItems = Object.values(build).some((item) => item !== null);
    if (!hasItems) {
      alert('Your build is empty. Select components first.');
      return;
    }
    navigate('/summary', { state: { build, owner: userId } });
  };

  const handleAddToBuild = (item) => {
    if (!item?.category || (userId && buildData.loadStatus !== 'fulfilled')) return;
    dispatch(changeBuild({ userId, change: { type: 'add', item } }));
  };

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
    sortBy,
    totalPages,
    isBuildLoading,
    handleGoToSummary,
    handleSearchChange,
    handleSelectedCategoryChange,
    handleSortChange,
    handleAddToBuild,
    handleRemoveFromBuild,
    handleClearBuild,
    handleUndoBuild,
    handleRedoBuild,
    handleAddNewComponent,
    retryBuildLoad: () => dispatch(loadBuild({ userId, force: true })),
    retryCatalogLoad: () => dispatch(fetchCatalog({ userId, force: true })),
  };
}
