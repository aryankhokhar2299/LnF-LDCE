import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { itemsApi } from '../services/api';
import {
  findMatchesForLostItem as findMatchesForLostEngine,
  findMatchesForFoundItem as findMatchesForFoundEngine,
  calculateItemSimilarity,
  MATCH_THRESHOLD
} from '../utils/matching/index.js';

const ItemsContext = createContext(null);

export const ItemsProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [lostItems, setLostItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch real items from backend APIs
  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [foundRes, lostRes] = await Promise.all([
        itemsApi.getFound({ limit: 100 }),
        itemsApi.getLost({ limit: 100 }),
      ]);

      const fetchedFound = foundRes.items || [];
      const fetchedLost = lostRes.items || [];

      setItems(fetchedFound);
      setLostItems(fetchedLost);
    } catch (err) {
      console.error('[ItemsContext] Failed to fetch items from backend API:', err);
      setError(err.message || 'Unable to connect to campus Lost & Found service.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Add Found Item
  const addFoundItem = async (itemData) => {
    try {
      const payload = {
        title: itemData.title?.trim(),
        category: itemData.category,
        brand: itemData.brand?.trim() || '',
        model: itemData.model?.trim() || '',
        color: itemData.color?.trim() || '',
        condition: itemData.condition || 'Good',
        location: itemData.location,
        subLocation: itemData.subLocation?.trim() || '',
        dateFound: itemData.dateFound ? new Date(itemData.dateFound) : new Date(),
        uniqueMarks: itemData.uniqueMarks?.trim() || '',
        description: itemData.description?.trim(),
        custodyLocation: itemData.custodyLocation?.trim() || 'Central Security Cabin (Gate No. 1)',
        imageId: itemData.imageId || null,
        tags: itemData.tags || [],
      };

      const res = await itemsApi.createFound(payload);
      const created = res.item;
      if (created) {
        setItems((prev) => [created, ...prev]);
      }
      return created;
    } catch (err) {
      console.error('[ItemsContext] addFoundItem failed:', err.message);
      throw err;
    }
  };

  // Add Lost Item
  const addLostItem = async (itemData) => {
    try {
      const payload = {
        title: itemData.title?.trim(),
        category: itemData.category,
        brand: itemData.brand?.trim() || '',
        model: itemData.model?.trim() || '',
        color: itemData.color?.trim() || '',
        location: itemData.location,
        subLocation: itemData.subLocation?.trim() || '',
        dateLost: itemData.dateLost ? new Date(itemData.dateLost) : new Date(),
        timeLost: itemData.timeLost?.trim() || '',
        uniqueMarks: itemData.uniqueMarks?.trim() || '',
        description: itemData.description?.trim(),
        imageId: itemData.imageId || null,
        contactPreference: itemData.contactPreference || 'portal-chat',
        additionalInfo: itemData.additionalInfo?.trim() || '',
      };

      const res = await itemsApi.createLost(payload);
      const created = res.item;
      if (created) {
        setLostItems((prev) => [created, ...prev]);
      }
      return created;
    } catch (err) {
      console.error('[ItemsContext] addLostItem failed:', err.message);
      throw err;
    }
  };

  // Update status for lost or found item
  const updateItemStatus = async (id, newStatus) => {
    const isLost = lostItems.some((it) => it.id === id || it._id === id);

    // Optimistic UI update
    if (isLost) {
      setLostItems((prev) =>
        prev.map((it) => (it.id === id || it._id === id ? { ...it, status: newStatus } : it))
      );
    } else {
      setItems((prev) =>
        prev.map((it) => (it.id === id || it._id === id ? { ...it, status: newStatus } : it))
      );
    }

    try {
      if (isLost) {
        await itemsApi.updateLost(id, { status: newStatus });
      } else {
        await itemsApi.updateFound(id, { status: newStatus });
      }
    } catch (err) {
      console.error('[ItemsContext] API status update error:', err.message);
    }
  };

  // Delete item from lost or found listings
  const deleteItem = async (id) => {
    const isLost = lostItems.some((it) => it.id === id || it._id === id);

    // Optimistic UI update
    setLostItems((prev) => prev.filter((it) => it.id !== id && it._id !== id));
    setItems((prev) => prev.filter((it) => it.id !== id && it._id !== id));

    try {
      if (isLost) {
        await itemsApi.deleteLost(id);
      } else {
        await itemsApi.deleteFound(id);
      }
    } catch (err) {
      console.error('[ItemsContext] API delete error:', err.message);
    }
  };

  // Get item by ID
  const getItemById = (id) => {
    return items.find((item) => item.id === id || item._id === id);
  };

  // Get lost item by ID
  const getLostItemById = (id) => {
    return lostItems.find((item) => item.id === id || item._id === id);
  };

  // Rule-based candidate matching using transparent weighted scoring
  const findMatchesForLost = (lostItem, customThreshold = MATCH_THRESHOLD) => {
    return findMatchesForLostEngine(lostItem, items, customThreshold);
  };

  const findMatchesForFound = (foundItem, customThreshold = MATCH_THRESHOLD) => {
    return findMatchesForFoundEngine(foundItem, lostItems, customThreshold);
  };

  return (
    <ItemsContext.Provider
      value={{
        items,
        lostItems,
        isLoading,
        error,
        refreshItems: fetchItems,
        addFoundItem,
        getItemById,
        addLostItem,
        getLostItemById,
        updateItemStatus,
        deleteItem,
        findMatchesForLostItem: findMatchesForLost,
        findMatchesForFoundItem: findMatchesForFound,
        calculateItemSimilarity,
        MATCH_THRESHOLD,
      }}
    >
      {children}
    </ItemsContext.Provider>
  );
};

export const useItems = () => {
  const context = useContext(ItemsContext);
  if (!context) {
    throw new Error('useItems must be used within an ItemsProvider');
  }
  return context;
};

export default ItemsProvider;
