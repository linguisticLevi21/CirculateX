import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';

const AppContext = createContext(null);

const MOCK_LISTINGS = [
  {
    id: 'mock-1',
    _id: 'mock-1',
    title: 'Sony A7 IV Full Frame Camera',
    category: 'Cameras',
    description: 'Professional mirrorless camera in mint condition. Includes 28-70mm kit lens, 2 batteries, charger, and a padded carry case. Perfect for weekend shoots or events.',
    pricePerDay: 800,
    deposit: 15000,
    lender: 'Arjun M.',
    rating: 4.9,
    totalLends: 38,
    distance: '1.2 km',
    available: true,
    imageEmoji: '📷',
    imageBg: 'linear-gradient(135deg, #1e1b4b, #312e81)',
    postedAt: Date.now() - 86400000 * 3,
  },
  {
    id: 'mock-2',
    _id: 'mock-2',
    title: 'PlayStation 5 Console',
    category: 'Gaming',
    description: 'PS5 Disc Edition with 2 controllers. Includes 3 games: Spider-Man 2, God of War Ragnarok, and FIFA 25. All sanitized and tested.',
    pricePerDay: 350,
    deposit: 30000,
    lender: 'Rahul K.',
    rating: 4.8,
    totalLends: 22,
    distance: '2.8 km',
    available: true,
    imageEmoji: '🎮',
    imageBg: 'linear-gradient(135deg, #0c4a6e, #075985)',
    postedAt: Date.now() - 86400000 * 7,
  },
  {
    id: 'mock-3',
    _id: 'mock-3',
    title: 'DJI Mavic 3 Pro Drone',
    category: 'Electronics',
    description: 'Flagship DJI drone with Hasselblad camera. Fly time 43 min. Includes 3 batteries, charging hub, ND filter set, and carry bag. Fully charged, ready to fly.',
    pricePerDay: 1200,
    deposit: 40000,
    lender: 'Priya S.',
    rating: 5.0,
    totalLends: 14,
    distance: '0.9 km',
    available: false,
    imageEmoji: '🚁',
    imageBg: 'linear-gradient(135deg, #064e3b, #065f46)',
    postedAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'mock-4',
    _id: 'mock-4',
    title: 'Bosch Professional Drill Set',
    category: 'Tools',
    description: 'Bosch GSB 18V-55 cordless drill set with 40-piece bit set, 2 batteries, and carrying case. Ideal for home renovation projects or furniture assembly.',
    pricePerDay: 120,
    deposit: 4000,
    lender: 'Vikram T.',
    rating: 4.7,
    totalLends: 55,
    distance: '3.1 km',
    available: true,
    imageEmoji: '🔨',
    imageBg: 'linear-gradient(135deg, #78350f, #92400e)',
    postedAt: Date.now() - 86400000 * 10,
  },
  {
    id: 'mock-5',
    _id: 'mock-5',
    title: 'Fender Stratocaster Electric Guitar',
    category: 'Music',
    description: 'American Standard Strat in sunburst finish. Comes with Fender amp, cable, picks, strap, and gig bag. Set up with fresh strings for ideal playability.',
    pricePerDay: 450,
    deposit: 20000,
    lender: 'Kavya R.',
    rating: 4.9,
    totalLends: 18,
    distance: '4.5 km',
    available: true,
    imageEmoji: '🎸',
    imageBg: 'linear-gradient(135deg, #4c1d95, #5b21b6)',
    postedAt: Date.now() - 86400000 * 5,
  },
  {
    id: 'mock-6',
    _id: 'mock-6',
    title: 'MacBook Pro 16" M3 Max',
    category: 'Electronics',
    description: '16GB RAM, 1TB SSD. Pristine condition. Comes with original MagSafe charger. Perfect for video editing, development, or design work on the go.',
    pricePerDay: 1500,
    deposit: 80000,
    lender: 'Aditya N.',
    rating: 4.8,
    totalLends: 9,
    distance: '1.7 km',
    available: true,
    imageEmoji: '💻',
    imageBg: 'linear-gradient(135deg, #1e293b, #0f172a)',
    postedAt: Date.now() - 86400000 * 1,
  },
];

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

const CATEGORY_GRADIENTS = {
  Electronics: 'linear-gradient(135deg, #1e293b, #0f172a)',
  Gaming: 'linear-gradient(135deg, #0c4a6e, #075985)',
  Cameras: 'linear-gradient(135deg, #1e1b4b, #312e81)',
  Tools: 'linear-gradient(135deg, #78350f, #92400e)',
  Music: 'linear-gradient(135deg, #4c1d95, #5b21b6)',
  Books: 'linear-gradient(135deg, #374151, #1f2937)',
  Outdoor: 'linear-gradient(135deg, #064e3b, #065f46)',
  Other: 'linear-gradient(135deg, #134e4a, #0f766e)',
};

const API_BASE = 'http://localhost:5000/api';

export const AppProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [listings, setListings] = useState(MOCK_LISTINGS);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [myBorrows, setMyBorrows] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [escrowBalance, setEscrowBalance] = useState(18000);
  const [socket, setSocket] = useState(null);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500);
  }, []);

  const removeToast = (id) => setToasts(prev => prev.filter(t => t.id !== id));

  // ── Fetch Current User Profile ───────────────────────────────────────────────
  const loadUserProfile = useCallback(async (authToken) => {
    if (!authToken) {
      setCurrentUser(null);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && data.data?.user) {
        setCurrentUser(data.data.user);
      } else {
        // Token expired or invalid
        localStorage.removeItem('token');
        setToken('');
        setCurrentUser(null);
      }
    } catch {
      // Backend offline or unreachable
    }
  }, []);

  // ── Fetch All Listings ───────────────────────────────────────────────────────
  const fetchListings = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/listings?limit=50`);
      const data = await res.json();
      if (res.ok && data.data?.listings && data.data.listings.length > 0) {
        const backendItems = data.data.listings.map(item => ({
          id: item._id,
          _id: item._id,
          title: item.title,
          category: item.category || 'Other',
          description: item.description,
          pricePerDay: item.pricePerDay,
          deposit: item.deposit,
          lender: item.lenderId?.name || (item.lenderId === currentUser?._id ? 'You' : 'Community Lender'),
          lenderId: item.lenderId?._id || item.lenderId,
          rating: item.rating || 4.9,
          totalLends: item.totalLends || 0,
          distance: item.location ? `${item.location}` : 'Nearby (1.5 km)',
          available: item.available !== false,
          imageEmoji: CATEGORY_EMOJI[item.category] || '📦',
          imageBg: CATEGORY_GRADIENTS[item.category] || 'linear-gradient(135deg, #134e4a, #0f766e)',
          postedAt: new Date(item.createdAt).getTime(),
        }));

        // Combine backend items with standard catalog mock items (avoiding duplicates)
        const combined = [...backendItems];
        MOCK_LISTINGS.forEach(mock => {
          if (!combined.some(b => b.title.toLowerCase() === mock.title.toLowerCase())) {
            combined.push(mock);
          }
        });
        setListings(combined);
      } else {
        // Fallback to local storage + mock
        const saved = localStorage.getItem('cx_listings');
        setListings(saved ? [...MOCK_LISTINGS, ...JSON.parse(saved)] : MOCK_LISTINGS);
      }
    } catch {
      const saved = localStorage.getItem('cx_listings');
      setListings(saved ? [...MOCK_LISTINGS, ...JSON.parse(saved)] : MOCK_LISTINGS);
    }
  }, [currentUser]);

  // ── Fetch Requests (Incoming for Lenders, Outgoing for Borrowers) ─────────────
  const fetchRequests = useCallback(async () => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) {
      // Load local shared requests fallback for offline simulation
      try {
        const localIncoming = JSON.parse(localStorage.getItem('cx_incoming_requests') || '[]');
        const localOutgoing = JSON.parse(localStorage.getItem('cx_outgoing_requests') || '[]');
        setIncomingRequests(localIncoming);
        setMyBorrows(localOutgoing);
      } catch {}
      return;
    }

    try {
      // Incoming
      const inRes = await fetch(`${API_BASE}/requests/incoming`, {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      const inData = await inRes.json();
      if (inRes.ok && inData.data?.requests) {
        setIncomingRequests(inData.data.requests);
      }

      // Outgoing
      const outRes = await fetch(`${API_BASE}/requests/outgoing`, {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      const outData = await outRes.json();
      if (outRes.ok && outData.data?.requests) {
        setMyBorrows(outData.data.requests);
      }
    } catch (err) {
      console.warn('Could not fetch requests from backend:', err.message);
    }
  }, []);

  // ── Initial Setup & Socket.io Connection ────────────────────────────────────
  useEffect(() => {
    const savedToken = localStorage.getItem('token') || '';
    setToken(savedToken);
    if (savedToken) {
      loadUserProfile(savedToken);
    }
    fetchListings();
    fetchRequests();
  }, [loadUserProfile, fetchListings, fetchRequests]);

  useEffect(() => {
    // Setup Socket.io real-time connection
    const currentToken = localStorage.getItem('token');
    const s = io('http://localhost:5000', {
      auth: { token: currentToken || undefined },
      transports: ['websocket', 'polling'],
    });

    s.on('connect', () => {
      console.log('🔌 Connected to CirculateX Socket.io server');
    });

    s.on('notification', (payload) => {
      console.log('📬 Notification received:', payload);
      const title = payload.title || 'Notification';
      const msg = payload.message || '';
      addToast(`${title}: ${msg}`, 'info');
      fetchRequests();
      fetchListings();
    });

    s.on('borrow_request_created', (req) => {
      console.log('📥 New Borrow Request Received:', req);
      addToast(`📥 New borrow request for "${req.listingId?.title || 'your listing'}"!`, 'success');
      fetchRequests();
    });

    s.on('request_updated', () => {
      fetchRequests();
      fetchListings();
    });

    setSocket(s);

    // Cross-tab storage listener so two tabs communicate instantly
    const handleStorageChange = (e) => {
      if (e.key === 'cx_incoming_requests' || e.key === 'cx_outgoing_requests' || e.key === 'cx_listings') {
        fetchRequests();
        fetchListings();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      s.disconnect();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [addToast, fetchRequests, fetchListings]);

  // ── Add Listing ─────────────────────────────────────────────────────────────
  const addListing = async (listing) => {
    const currentToken = localStorage.getItem('token');
    let createdItem = null;

    if (currentToken) {
      try {
        const res = await fetch(`${API_BASE}/listings`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentToken}`,
          },
          body: JSON.stringify({
            title: listing.title,
            category: listing.category,
            description: listing.description,
            pricePerDay: Number(listing.pricePerDay),
            deposit: Number(listing.deposit),
          }),
        });
        const data = await res.json();
        if (res.ok && data.data?.listing) {
          createdItem = data.data.listing;
        }
      } catch (err) {
        console.warn('Backend listing creation error, storing locally:', err.message);
      }
    }

    const newListing = {
      ...listing,
      id: createdItem?._id || `user-${Date.now()}`,
      _id: createdItem?._id || `user-${Date.now()}`,
      lender: currentUser?.name || 'You',
      lenderId: currentUser?._id || 'my-user-id',
      rating: null,
      totalLends: 0,
      distance: currentUser?.location || 'Your area',
      available: true,
      imageBg: CATEGORY_GRADIENTS[listing.category] || 'linear-gradient(135deg, #134e4a, #0f766e)',
      imageEmoji: CATEGORY_EMOJI[listing.category] || '📦',
      postedAt: Date.now(),
    };

    setListings(prev => {
      const updated = [newListing, ...prev];
      const userListings = updated.filter(l => String(l.id).startsWith('user-'));
      localStorage.setItem('cx_listings', JSON.stringify(userListings));
      return updated;
    });

    fetchListings();
    return newListing;
  };

  // ── Create Borrow Request ───────────────────────────────────────────────────
  const createBorrowRequest = async ({ listingId, itemTitle, startDate, endDate, message, pricePerDay = 300, deposit = 5000, lenderId }) => {
    const currentToken = localStorage.getItem('token');
    let backendSuccess = false;

    if (currentToken && listingId && !String(listingId).startsWith('mock-') && !String(listingId).startsWith('user-')) {
      try {
        const res = await fetch(`${API_BASE}/requests`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentToken}`,
          },
          body: JSON.stringify({
            listingId,
            startDate,
            endDate,
            message,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          backendSuccess = true;
          addToast(`📥 Borrow request sent to lender!`, 'success');
          fetchRequests();
          return { success: true, data: data.data?.request };
        } else {
          console.warn('Backend request failed:', data.message);
        }
      } catch (err) {
        console.warn('Error sending borrow request to backend:', err.message);
      }
    }

    // Fallback: Local shared storage borrow request creation
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
    const totalCost = diffDays * pricePerDay;

    const mockRequest = {
      _id: `req-${Date.now()}`,
      id: `req-${Date.now()}`,
      listingId: {
        _id: listingId || 'item-1',
        title: itemTitle || 'Requested Item',
        category: 'Electronics',
        pricePerDay,
        deposit,
      },
      borrowerId: {
        _id: currentUser?._id || 'borrower-id',
        name: currentUser?.name || 'Borrower',
        phone: currentUser?.phone || '9876543210',
      },
      lenderId: lenderId || 'lender-id',
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      totalDays: diffDays,
      totalCost,
      depositAmount: deposit,
      message: message || '',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    // Save to outgoing for current user
    setMyBorrows(prev => {
      const updated = [mockRequest, ...prev];
      localStorage.setItem('cx_outgoing_requests', JSON.stringify(updated));
      return updated;
    });

    // Save to incoming for lender
    const currentIncoming = JSON.parse(localStorage.getItem('cx_incoming_requests') || '[]');
    const updatedIncoming = [mockRequest, ...currentIncoming];
    localStorage.setItem('cx_incoming_requests', JSON.stringify(updatedIncoming));
    setIncomingRequests(updatedIncoming);

    // Trigger local toast
    addToast(`📥 Borrow request for "${itemTitle}" sent to lender!`, 'success');

    // Also simulate socket broadcast if connected
    if (socket) {
      socket.emit('new_message', {
        text: `Borrow request for ${itemTitle}`,
      });
    }

    return { success: true, data: mockRequest };
  };

  // ── Approve Borrow Request ──────────────────────────────────────────────────
  const approveRequest = async (requestId) => {
    const currentToken = localStorage.getItem('token');
    if (currentToken && !String(requestId).startsWith('req-')) {
      try {
        const res = await fetch(`${API_BASE}/requests/${requestId}/approve`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
        const data = await res.json();
        if (res.ok) {
          addToast('✅ Request Approved! Security deposit held in escrow.', 'success');
          fetchRequests();
          fetchListings();
          return { success: true };
        }
      } catch (err) {
        console.warn('Approve error:', err.message);
      }
    }

    // Local state fallback
    setIncomingRequests(prev => {
      const updated = prev.map(r => (r._id === requestId || r.id === requestId) ? { ...r, status: 'APPROVED' } : r);
      localStorage.setItem('cx_incoming_requests', JSON.stringify(updated));
      return updated;
    });
    setMyBorrows(prev => {
      const updated = prev.map(r => (r._id === requestId || r.id === requestId) ? { ...r, status: 'APPROVED' } : r);
      localStorage.setItem('cx_outgoing_requests', JSON.stringify(updated));
      return updated;
    });
    setEscrowBalance(b => b + 5000);
    addToast('✅ Request Approved! Security deposit is now held in escrow.', 'success');
    return { success: true };
  };

  // ── Reject Borrow Request ───────────────────────────────────────────────────
  const rejectRequest = async (requestId) => {
    const currentToken = localStorage.getItem('token');
    if (currentToken && !String(requestId).startsWith('req-')) {
      try {
        const res = await fetch(`${API_BASE}/requests/${requestId}/reject`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
        const data = await res.json();
        if (res.ok) {
          addToast('Request declined.', 'info');
          fetchRequests();
          return { success: true };
        }
      } catch (err) {
        console.warn('Reject error:', err.message);
      }
    }

    // Local state fallback
    setIncomingRequests(prev => {
      const updated = prev.map(r => (r._id === requestId || r.id === requestId) ? { ...r, status: 'REJECTED' } : r);
      localStorage.setItem('cx_incoming_requests', JSON.stringify(updated));
      return updated;
    });
    setMyBorrows(prev => {
      const updated = prev.map(r => (r._id === requestId || r.id === requestId) ? { ...r, status: 'REJECTED' } : r);
      localStorage.setItem('cx_outgoing_requests', JSON.stringify(updated));
      return updated;
    });
    addToast('Request declined.', 'info');
    return { success: true };
  };

  // ── Logout ──────────────────────────────────────────────────────────────────
  const logout = () => {
    localStorage.removeItem('token');
    setToken('');
    setCurrentUser(null);
    setIncomingRequests([]);
    setMyBorrows([]);
    addToast('Logged out successfully', 'info');
  };

  const pendingIncomingCount = incomingRequests.filter(r => r.status === 'PENDING').length;

  return (
    <AppContext.Provider
      value={{
        currentUser,
        token,
        loadUserProfile,
        logout,
        listings,
        addListing,
        fetchListings,
        incomingRequests,
        myBorrows,
        createBorrowRequest,
        approveRequest,
        rejectRequest,
        fetchRequests,
        pendingIncomingCount,
        toasts,
        addToast,
        removeToast,
        escrowBalance,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
