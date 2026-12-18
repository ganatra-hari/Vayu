import React, { useEffect, useState } from 'react';

const EMPTY_PRODUCT = {
  slug: '',
  num: '05',
  badge: 'HARDWARE',
  name: '',
  sub: '',
  description: '',
  imageUrl: '',
};

const EMPTY_USER = {
  name: '',
  email: '',
  phone: '',
  company: '',
  password: '',
  isVerified: true,
};

export default function DashboardModal({ open, onClose, token, user, onUserUpdated, onLogout, onProductsChanged }) {
  const isAdmin = user?.role === 'admin';
  const [tab, setTab] = useState(isAdmin ? 'products' : 'profile');
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [activity, setActivity] = useState({ activeNow: [], recentLogins: [] });
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingProductId, setEditingProductId] = useState(null);
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [editingUserId, setEditingUserId] = useState(null);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    company: user?.company || '',
    password: '',
  });
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setTab(user.role === 'admin' ? 'products' : 'profile');
    setProfileForm({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      company: user.company || '',
      password: '',
    });
    if (user.role === 'admin') {
      loadAdminData();
    }
  }, [open, user]);

  if (!open || !user) return null;

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const loadAdminData = async () => {
    try {
      const [pRes, uRes, iRes, aRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/users', { headers: authHeaders }),
        fetch('/api/inquiries', { headers: authHeaders }),
        fetch('/api/users/activity', { headers: authHeaders }),
      ]);
      const pData = await pRes.json();
      const uData = await uRes.json();
      const iData = await iRes.json();
      const aData = await aRes.json();
      if (pData.products) setProducts(pData.products);
      if (uData.users) setUsers(uData.users);
      if (iData.inquiries) setInquiries(iData.inquiries);
      if (aData.activeNow || aData.recentLogins) {
        setActivity({ activeNow: aData.activeNow || [], recentLogins: aData.recentLogins || [] });
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploadingPhoto(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/products/upload', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image upload failed');
      setProductForm((prev) => ({ ...prev, imageUrl: data.url }));
      setStatusMsg('Photo uploaded from PC.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      const url = editingProductId ? `/api/products/${editingProductId}` : '/api/products';
      const method = editingProductId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify({
          ...productForm,
          gallery: productForm.imageUrl ? [productForm.imageUrl] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save product');
      setStatusMsg(editingProductId ? 'Product updated.' : 'Product created.');
      setProductForm(EMPTY_PRODUCT);
      setEditingProductId(null);
      await loadAdminData();
      onProductsChanged();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE', headers: authHeaders });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete product');
      setStatusMsg('Product deleted.');
      await loadAdminData();
      onProductsChanged();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      const url = editingUserId ? `/api/users/${editingUserId}` : '/api/users';
      const method = editingUserId ? 'PUT' : 'POST';
      const payload = { ...userForm };
      if (!payload.password) delete payload.password;
      const res = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save user');
      setStatusMsg(editingUserId ? 'User updated.' : 'User created.');
      setUserForm(EMPTY_USER);
      setEditingUserId(null);
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteUser = async (id) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE', headers: authHeaders });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete user');
      setStatusMsg('User deleted.');
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      const endpoint = isAdmin ? '/api/users/admin/profile' : '/api/auth/me';
      const payload = { ...profileForm };
      if (!payload.password) delete payload.password;
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');
      const updated = data.admin || data.user;
      onUserUpdated(updated);
      setStatusMsg('Profile updated.');
      setProfileForm((p) => ({ ...p, password: '' }));
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteOwnAccount = async () => {
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/me', { method: 'DELETE', headers: authHeaders });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      onLogout();
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleInquiryAction = async (id, action) => {
    setErrorMsg('');
    try {
      if (action === 'delete') {
        await fetch(`/api/inquiries/${id}`, { method: 'DELETE', headers: authHeaders });
      } else {
        await fetch(`/api/inquiries/${id}`, {
          method: 'PUT',
          headers: authHeaders,
          body: JSON.stringify({ status: action }),
        });
      }
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-box dash-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <div className="dash-head">
          <div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--cyan)' }}>
              {isAdmin ? 'SINGLE ADMIN CONSOLE' : 'USER ACCOUNT'} · {user.authProvider?.toUpperCase()}
            </div>
            <h3 style={{ fontSize: 24, fontWeight: 900 }}>
              {user.name} <span className="prod-badge mono">{user.role.toUpperCase()}</span>
            </h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              onLogout();
              onClose();
            }}
          >
            LOGOUT
          </button>
        </div>

        <div className="auth-tabs mono">
          {isAdmin && (
            <>
              <button type="button" className={`auth-tab ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
                PRODUCTS ({products.length})
              </button>
              <button type="button" className={`auth-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
                USERS ({users.length})
              </button>
              <button type="button" className={`auth-tab ${tab === 'inquiries' ? 'active' : ''}`} onClick={() => setTab('inquiries')}>
                MESSAGES ({inquiries.length})
              </button>
              <button type="button" className={`auth-tab ${tab === 'activity' ? 'active' : ''}`} onClick={() => setTab('activity')}>
                LIVE &amp; LOGINS ({activity.activeNow.length})
              </button>
            </>
          )}
          <button type="button" className={`auth-tab ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
            {isAdmin ? 'ADMIN PROFILE' : 'MY PROFILE'}
          </button>
        </div>

        {errorMsg && <div className="auth-alert error">{errorMsg}</div>}
        {statusMsg && <div className="auth-alert info">{statusMsg}</div>}

        {isAdmin && tab === 'products' && (
          <div className="dash-grid">
            <form onSubmit={handleSaveProduct} className="auth-form dash-card">
              <div className="mono" style={{ fontSize: 11, fontWeight: 700 }}>
                {editingProductId ? 'EDIT PRODUCT' : 'ADD NEW PRODUCT'}
              </div>
              <div className="auth-row">
                <label>
                  <span>SLUG</span>
                  <input required value={productForm.slug} onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })} placeholder="e.g. lidar-v2" />
                  <small className="field-hint">Unique URL ID (lowercase, no spaces)</small>
                </label>
                <label>
                  <span>NUMBER</span>
                  <input required value={productForm.num} onChange={(e) => setProductForm({ ...productForm, num: e.target.value })} placeholder="e.g. 07" />
                  <small className="field-hint">Display order (01, 02, ...)</small>
                </label>
              </div>
              <div className="auth-row">
                <label>
                  <span>BADGE</span>
                  <input required value={productForm.badge} onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })} placeholder="e.g. HARDWARE" />
                  <small className="field-hint">Category tag (POWER, NAVIGATION, etc.)</small>
                </label>
                <label>
                  <span>NAME</span>
                  <input required value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} placeholder="e.g. VayuLiDAR Pro" />
                  <small className="field-hint">Main product title shown on card</small>
                </label>
              </div>
              <label>
                <span>SUBTITLE</span>
                <input required value={productForm.sub} onChange={(e) => setProductForm({ ...productForm, sub: e.target.value })} placeholder="e.g. 360° SOLID-STATE · 120M RANGE" />
                <small className="field-hint">Short spec summary under the title</small>
              </label>
              <label>
                <span>PRODUCT PHOTO (UNIQUE)</span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input value={productForm.imageUrl} onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })} placeholder="Select from PC or paste /images/..." />
                  <label className="btn btn-ghost" style={{ flex: 'none', padding: '9px 14px', fontSize: 11, cursor: 'pointer', flexDirection: 'row' }}>
                    {uploadingPhoto ? 'UPLOADING...' : 'BROWSE PC'}
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoUpload} disabled={uploadingPhoto} />
                  </label>
                </div>
                <small className="field-hint">Choose a unique image from your PC (PNG, JPG, WEBP)</small>
                {productForm.imageUrl && (
                  <img
                    src={productForm.imageUrl}
                    alt="Preview"
                    style={{ marginTop: 6, width: '100%', maxHeight: 120, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--line)' }}
                  />
                )}
              </label>
              <label>
                <span>DESCRIPTION</span>
                <textarea rows={2} required value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} placeholder="Describe key capabilities, interfaces, and supported firmware..." />
                <small className="field-hint">Shown on the product card and detail modal</small>
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary">
                  {editingProductId ? 'UPDATE PRODUCT' : 'CREATE PRODUCT'}
                </button>
                {editingProductId && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setEditingProductId(null);
                      setProductForm(EMPTY_PRODUCT);
                    }}
                  >
                    CANCEL
                  </button>
                )}
              </div>
            </form>

            <div className="dash-list">
              {products.map((p) => (
                <div key={p._id || p.slug} className="dash-item">
                  <div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--cyan)' }}>
                      {p.num} · {p.badge} ({p.slug})
                    </div>
                    <b>{p.name}</b>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: 11 }}
                      onClick={() => {
                        setEditingProductId(p._id);
                        setProductForm({
                          slug: p.slug,
                          num: p.num,
                          badge: p.badge,
                          name: p.name,
                          sub: p.sub,
                          description: p.description,
                          imageUrl: p.imageUrl || '',
                        });
                      }}
                    >
                      EDIT
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: 11, color: '#dc2626' }}
                      onClick={() => handleDeleteProduct(p._id)}
                    >
                      DEL
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isAdmin && tab === 'users' && (
          <div className="dash-grid">
            <form onSubmit={handleSaveUser} className="auth-form dash-card">
              <div className="mono" style={{ fontSize: 11, fontWeight: 700 }}>
                {editingUserId ? 'EDIT USER' : 'CREATE USER (ROLE: USER)'}
              </div>
              <label>
                <span>NAME</span>
                <input required value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
              </label>
              <div className="auth-row">
                <label>
                  <span>EMAIL</span>
                  <input type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
                </label>
                <label>
                  <span>PHONE</span>
                  <input value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
                </label>
              </div>
              <div className="auth-row">
                <label>
                  <span>COMPANY</span>
                  <input value={userForm.company} onChange={(e) => setUserForm({ ...userForm, company: e.target.value })} />
                </label>
                <label>
                  <span>{editingUserId ? 'NEW PASSWORD (OPT)' : 'PASSWORD'}</span>
                  <input type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
                </label>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary">
                  {editingUserId ? 'UPDATE USER' : 'CREATE USER'}
                </button>
                {editingUserId && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setEditingUserId(null);
                      setUserForm(EMPTY_USER);
                    }}
                  >
                    CANCEL
                  </button>
                )}
              </div>
            </form>

            <div className="dash-list">
              {users.map((u) => (
                <div key={u._id} className="dash-item">
                  <div>
                    <div className="mono" style={{ fontSize: 11, color: u.role === 'admin' ? 'var(--orange)' : 'var(--cyan)' }}>
                      {u.role.toUpperCase()} · {u.authProvider?.toUpperCase()} · {u.isVerified ? 'VERIFIED' : 'PENDING'}
                    </div>
                    <b>{u.name}</b>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{u.email || u.phone}</div>
                    <div className="mono" style={{ fontSize: 10.5, color: '#15803d', marginTop: 2 }}>
                      PW: {u.passwordEncryption || 'bcrypt encrypted'}
                    </div>
                  </div>
                  {u.role !== 'admin' && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '6px 10px', fontSize: 11, color: '#dc2626' }}
                        onClick={() => handleDeleteUser(u._id)}
                      >
                        DEL
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {isAdmin && tab === 'inquiries' && (
          <div className="dash-list">
            {inquiries.length === 0 ? (
              <div style={{ color: 'var(--muted)', padding: 16 }}>No inquiries yet.</div>
            ) : (
              inquiries.map((inq) => (
                <div key={inq._id} className="dash-item">
                  <div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--cyan)' }}>
                      {inq.productSlug?.toUpperCase()} · QTY {inq.quantity} · {inq.status?.toUpperCase()}
                    </div>
                    <b>
                      {inq.name} ({inq.email})
                    </b>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{inq.message}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: 11 }}
                      onClick={() => handleInquiryAction(inq._id, 'reviewed')}
                    >
                      MARK REVIEWED
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: 11, color: '#dc2626' }}
                      onClick={() => handleInquiryAction(inq._id, 'delete')}
                    >
                      DEL
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {isAdmin && tab === 'activity' && (
          <div className="dash-grid">
            <div className="dash-card">
              <div className="mono" style={{ fontSize: 11, fontWeight: 700, color: '#15803d', marginBottom: 10 }}>
                CURRENTLY WATCHING WEB ({activity.activeNow.length})
              </div>
              <div className="dash-list">
                {activity.activeNow.length === 0 ? (
                  <div style={{ color: 'var(--muted)', fontSize: 13 }}>No active logged-in accounts right now.</div>
                ) : (
                  activity.activeNow.map((u) => (
                    <div key={u._id} className="dash-item">
                      <div>
                        <div className="mono" style={{ fontSize: 10.5, color: '#15803d' }}>
                          ● LIVE · {u.role.toUpperCase()}
                        </div>
                        <b>{u.name}</b>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{u.email || u.phone}</div>
                      </div>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {new Date(u.lastActiveAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="dash-card">
              <div className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--cyan)', marginBottom: 10 }}>
                RECENT LOGINS ({activity.recentLogins.length})
              </div>
              <div className="dash-list">
                {activity.recentLogins.length === 0 ? (
                  <div style={{ color: 'var(--muted)', fontSize: 13 }}>No login history yet.</div>
                ) : (
                  activity.recentLogins.map((u) => (
                    <div key={u._id} className="dash-item">
                      <div>
                        <div className="mono" style={{ fontSize: 10.5, color: 'var(--cyan)' }}>
                          {u.authProvider?.toUpperCase()} · {u.loginCount || 1} LOGINS
                        </div>
                        <b>{u.name}</b>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{u.email || u.phone}</div>
                      </div>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {new Date(u.lastLoginAt).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="auth-form dash-card">
            <div className="auth-row">
              <label>
                <span>NAME</span>
                <input required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
              </label>
              <label>
                <span>COMPANY</span>
                <input value={profileForm.company} onChange={(e) => setProfileForm({ ...profileForm, company: e.target.value })} />
              </label>
            </div>
            <div className="auth-row">
              <label>
                <span>EMAIL</span>
                <input type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} />
              </label>
              <label>
                <span>PHONE</span>
                <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
              </label>
            </div>
            <label>
              <span>NEW PASSWORD (LEAVE BLANK TO KEEP CURRENT)</span>
              <input type="password" value={profileForm.password} onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} />
            </label>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary">
                SAVE PROFILE
              </button>
              {!isAdmin && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ color: '#dc2626' }}
                  onClick={handleDeleteOwnAccount}
                >
                  DELETE MY ACCOUNT
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
