import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import {
  API_ORIGIN,
  authApi,
  listingsApi,
  requestsApi,
  paymentsApi,
  escrowApi,
  reviewsApi,
} from '../services/api';

const AppContext = createContext(null);

export const CATEGORY_EMOJI = {
  Electronics: '⚡',
  Gaming: '🎮',
  Cameras: '📷',
  Tools: '🔧',
  Music: '🎵',
  Books: '📚',
  Outdoor: '🏕️',
  Other: '📦',
};

export const CATEGORY_GRADIENTS = {
  Electronics: 'linear-gradient(135deg, #1e293b, #0f172a)',
  Gaming: 'linear-gradient(135deg, #0c4a6e, #075985)',
  Cameras: 'linear-gradient(135deg, #1e1b4b, #312e81)',
  Tools: 'linear-gradient(135deg, #78350f, #92400e)',
  Music: 'linear-gradient(135deg, #4c1d95, #5b21b6)',
  Books: 'linear-gradient(135deg, #14532d, #1f2937)',
  Outdoor: 'linear-gradient(135deg, #064e3b, #065f46)',
  Other: 'linear-gradient(135deg, #134e4a, #0f766e)',
};

const EMPTY_SUMMARY = {
  activeEscrowBalance: 0,
  heldAsBorrower: 0,
  totalReleasedRefunds: 0,
  totalLenderEarnings: 0,
  pendingLenderEarnings: 0,
  activeEscrowsCount: 0,
  recentTransactions: [],
};

const normalizeListing = (item, currentUserId) => ({
  id: item._id,
  _id: item._id,
  title: item.title,
  category: item.category || 'Other',
  condition: item.condition || 'Good',
  description: item.description,
  pricePerDay: item.pricePerDay,
  deposit: item.deposit,
  minDays: item.minDays || 1,
  maxDays: item.maxDays || 30,
  images: item.images || [],
  lender:
    item.lenderId?.name ||
    (currentUserId && (item.lenderId === currentUserId || item.lenderId?._id === currentUserId)
      ? 'You'
      : 'Community Lender'),
  lenderId: item.lenderId?._id || item.lenderId,
  rating: item.rating || null,
  ratingCount: item.ratingCount || 0,
  totalLends: item.totalLends || 0,
  distance: item.location || 'Local pickup',
  location: item.location || '',
  available: item.available !== false,
  imageEmoji: CATEGORY_EMOJI[item.category] || '📦',
  imageBg: CATEGORY_GRADIENTS[item.category] || CATEGORY_GRADIENTS.Other,
  postedAt: new Date(item.createdAt).getTime(),
});

export const AppProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cx_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [myBorrows, setMyBorrows] = useState([]);
  const [paymentsHistory, setPaymentsHistory] = useState([]);
  const [escrowsList, setEscrowsList] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState(EMPTY_SUMMARY);
  const [toasts, setToasts] = useState([]);
  const [socket, setSocket] = useState(null);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setSession = useCallback((accessToken, user) => {
    if (accessToken) {
      localStorage.setItem('token', accessToken);
      setToken(accessToken);
    }
    if (user) {
      localStorage.setItem('cx_user', JSON.stringify(user));
      setCurrentUser(user);
    }
  }, []);

  const loadUserProfile = useCallback(async (authToken) => {
    const activeToken = authToken || localStorage.getItem('token');
    if (!activeToken) {
      setCurrentUser(null);
      return null;
    }
    try {
      const res = await authApi.me();
      const userData = res.data?.user || res.data;
      if (userData?._id) {
        setCurrentUser(userData);
        localStorage.setItem('cx_user', JSON.stringify(userData));
        return userData;
      }
    } catch {
      if (!localStorage.getItem('token')) {
        setCurrentUser(null);
        setToken('');
      }
    }
    return null;
  }, []);

  const updateUserProfile = async ({ name, phone, location }) => {
    const res = await authApi.updateProfile({ name, phone, location });
    const updated = res.data?.user || res.data;
    if (updated) {
      setCurrentUser(updated);
      localStorage.setItem('cx_user', JSON.stringify(updated));
      addToast('Profile updated!', 'success');
    }
    return updated;
  };

  const fetchListings = useCallback(async () => {
    setLoadingListings(true);
    try {
      const res = await listingsApi.getAll({ limit: 50 });
      const raw = res.data?.listings || [];
      let savedUserId = null;
      try {
        const u = JSON.parse(localStorage.getItem('cx_user') || 'null');
        savedUserId = u?._id || null;
      } catch {}
      setListings(raw.map((item) => normalizeListing(item, savedUserId)));
    } catch (err) {
      console.warn('Could not fetch listings:', err.message);
    } finally {
      setLoadingListings(false);
    }
  }, []);

  const fetchRequests = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setIncomingRequests([]);
      setMyBorrows([]);
      return;
    }
    try {
      const [inRes, outRes] = await Promise.all([
        requestsApi.getIncoming(),
        requestsApi.getOutgoing(),
      ]);
      setIncomingRequests(inRes.data?.requests || []);
      setMyBorrows(outRes.data?.requests || []);
    } catch (err) {
      console.warn('Could not fetch requests:', err.message);
    }
  }, []);

  const fetchPaymentSummary = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setPaymentSummary(EMPTY_SUMMARY);
      setPaymentsHistory([]);
      setEscrowsList([]);
      return;
    }
    try {
      const [sumRes, histRes, escRes] = await Promise.all([
        paymentsApi.getSummary(),
        paymentsApi.getHistory(),
        escrowApi.getMy(),
      ]);
      if (sumRes.data) setPaymentSummary({ ...EMPTY_SUMMARY, ...sumRes.data });
      if (histRes.data?.payments) setPaymentsHistory(histRes.data.payments);
      if (escRes.data?.escrows) setEscrowsList(escRes.data.escrows);
    } catch (err) {
      console.warn('Could not fetch payment summary:', err.message);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchListings(), fetchRequests(), fetchPaymentSummary()]);
  }, [fetchListings, fetchRequests, fetchPaymentSummary]);

  useEffect(() => {
    const savedToken = localStorage.getItem('token') || '';
    setToken(savedToken);
    if (savedToken) {
      loadUserProfile(savedToken).then(() => refreshAll());
    } else {
      fetchListings();
    }
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Socket.io connection synchronized with auth token
  useEffect(() => {
    const s = io(API_ORIGIN, {
      auth: { token: token || undefined },
      transports: ['websocket', 'polling'],
    });

    s.on('notification', (payload) => {
      const title = payload.title || 'Update';
      const msg = payload.message || '';
      addToast(msg ? `${title}: ${msg}` : title, 'info');
      fetchRequests();
      fetchListings();
      fetchPaymentSummary();
    });

    s.on('borrow_request_created', () => {
      fetchRequests();
    });

    s.on('request_updated', () => {
      fetchRequests();
      fetchListings();
      fetchPaymentSummary();
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [token, addToast, fetchRequests, fetchListings, fetchPaymentSummary]);

  const addListing = async (listing) => {
    const res = await listingsApi.create(listing);
    const created = res.data?.listing;
    await fetchListings();
    return created ? normalizeListing(created, currentUser?._id) : null;
  };

  const updateListing = async (id, updates) => {
    const res = await listingsApi.update(id, updates);
    await fetchListings();
    addToast('Listing updated', 'success');
    return res.data?.listing;
  };

  const deleteListing = async (id) => {
    await listingsApi.remove(id);
    await fetchListings();
    addToast('Listing deleted', 'info');
  };

  const createBorrowRequest = async ({ listingId, startDate, endDate, message }) => {
    const res = await requestsApi.create({ listingId, startDate, endDate, message });
    addToast('Borrow request sent to lender!', 'success');
    await fetchRequests();
    return { success: true, data: res.data?.request };
  };

  const approveRequest = async (requestId) => {
    await requestsApi.approve(requestId);
    addToast('Request accepted! Borrower notified to pay escrow.', 'success');
    await refreshAll();
    return { success: true };
  };

  const rejectRequest = async (requestId) => {
    await requestsApi.reject(requestId);
    addToast('Request declined.', 'info');
    await fetchRequests();
    return { success: true };
  };

  const cancelRequest = async (requestId, reason) => {
    await requestsApi.cancel(requestId, reason);
    addToast('Request cancelled.', 'info');
    await refreshAll();
    return { success: true };
  };

  const processPayment = async ({ requestId, method = 'UPI', upiId, cardNumber, bankName }) => {
    const res = await paymentsApi.checkout({ requestId, method, upiId, cardNumber, bankName });
    addToast('Payment successful! Deposit locked in escrow.', 'success');
    await refreshAll();
    return { success: true, data: res.data };
  };

  const releaseEscrow = async (requestId) => {
    await escrowApi.release(requestId);
    addToast('Return confirmed! Security deposit refunded to borrower.', 'success');
    await refreshAll();
    return { success: true };
  };

  const claimEscrow = async ({ requestId, reason, deductionAmount }) => {
    await escrowApi.claim({ requestId, reason, deductionAmount });
    addToast('Damage claim filed. Escrow marked as disputed.', 'info');
    await refreshAll();
    return { success: true };
  };

  const settleEscrow = async ({ requestId, deductionAmount, note }) => {
    await escrowApi.settle({ requestId, deductionAmount, note });
    addToast('Escrow settled and item marked returned.', 'success');
    await refreshAll();
    return { success: true };
  };

  const submitReview = async ({ requestId, rating, comment }) => {
    await reviewsApi.create({ requestId, rating, comment });
    addToast('Review submitted. Thank you!', 'success');
    await fetchListings();
    return { success: true };
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('token')) {
        await authApi.logout();
      }
    } catch {}
    localStorage.removeItem('token');
    localStorage.removeItem('cx_user');
    setToken('');
    setCurrentUser(null);
    setIncomingRequests([]);
    setMyBorrows([]);
    setPaymentsHistory([]);
    setEscrowsList([]);
    setPaymentSummary(EMPTY_SUMMARY);
    addToast('Signed out successfully', 'info');
  };

  const pendingIncomingCount = incomingRequests.filter((r) => r.status === 'PENDING').length;
  const approvedAwaitingPayCount = myBorrows.filter((r) => r.status === 'APPROVED').length;
  const escrowBalance = paymentSummary.activeEscrowBalance || 0;

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        setSession,
        token,
        socket,
        loadUserProfile,
        updateUserProfile,
        logout,
        listings,
        loadingListings,
        addListing,
        updateListing,
        deleteListing,
        fetchListings,
        incomingRequests,
        myBorrows,
        paymentsHistory,
        escrowsList,
        paymentSummary,
        escrowBalance,
        processPayment,
        releaseEscrow,
        claimEscrow,
        settleEscrow,
        createBorrowRequest,
        approveRequest,
        rejectRequest,
        cancelRequest,
        submitReview,
        fetchRequests,
        fetchPaymentSummary,
        refreshAll,
        pendingIncomingCount,
        approvedAwaitingPayCount,
        toasts,
        addToast,
        removeToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
