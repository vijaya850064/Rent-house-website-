/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, Search, Plus, User as UserIcon, LogOut, 
  MapPin, DollarSign, Layout, Shield, CheckCircle, 
  Clock, TrendingUp, Info, Menu, X, ArrowRight
} from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import api from './services/api';
import { Property, Booking } from './types';
import { getPropertyInsights } from './services/geminiService';
import { cn } from './lib/utils';

// --- Shared Components ---

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }>(
  ({ className, variant = 'primary', ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        variant === 'primary' ? 'btn-primary' : 'btn-secondary',
        className
      )}
      {...props}
    />
  )
);

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-lg bg-natural-bg rounded-[32px] shadow-xl overflow-hidden border border-natural-line"
        >
          <div className="flex items-center justify-between p-8 border-b border-natural-line bg-white text-natural-olive">
            <h3 className="text-2xl font-bold font-serif">{title}</h3>
            <button onClick={onClose} className="p-2 hover:bg-natural-bg rounded-full transition-colors"><X size={20} /></button>
          </div>
          <div className="p-8 max-h-[80vh] overflow-y-auto">
            {children}
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

// --- Pages ---

const Landing = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [filters, setFilters] = useState({ location: '', maxPrice: '', type: '' });
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchProperties = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/properties', { params: filters });
      setProperties(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, [filters]);

  return (
    <div className="space-y-12">
      {/* Search Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-5xl font-bold text-natural-olive mb-2">Find a Home</h1>
          <p className="text-neutral-500 font-sans uppercase text-xs tracking-widest font-semibold">Boutique Properties & Estates</p>
        </div>
        <div className="flex flex-wrap gap-4 items-end">
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Location</label>
            <div className="relative">
              <input 
                type="text" 
                className="input-natural pl-10 min-w-[200px]" 
                placeholder="City, Area..."
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              />
              <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Price Range</label>
            <input 
              type="number" 
              className="input-natural" 
              placeholder="Max Price"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Type</label>
            <select 
              className="input-natural min-w-[140px]"
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="">All Types</option>
              <option value="Apartment">Apartment</option>
              <option value="Villa">Villa</option>
              <option value="Condo">Condo</option>
              <option value="Office">Office</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-12">
        <section>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {[1, 2, 4].map(n => <div key={n} className="h-[400px] bg-white rounded-[32px] animate-pulse" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {properties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
              {properties.length === 0 && (
                <div className="col-span-full py-20 text-center bg-white rounded-[32px] border border-natural-line">
                  <Search size={48} className="mx-auto text-neutral-200 mb-4" />
                  <p className="text-neutral-500 font-serif text-xl italic">No properties match your journey.</p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Sidebar Stats */}
        <aside className="space-y-8">
          <div className="bg-natural-olive text-white rounded-[32px] p-8 space-y-8 shadow-xl">
            <h2 className="text-2xl font-bold font-serif mb-2">Market Pulse</h2>
            
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-6">
                <div className="text-3xl font-light mb-1">+4.2%</div>
                <div className="text-[10px] uppercase tracking-widest opacity-60 font-semibold font-sans">Area Appreciation</div>
              </div>
              
              <div className="border-b border-white/10 pb-6">
                <div className="text-3xl font-light mb-1">{properties.length * 3 + 4}</div>
                <div className="text-[10px] uppercase tracking-widest opacity-60 font-semibold font-sans">New Listings Today</div>
              </div>
              
              <div className="pb-2">
                <div className="text-3xl font-light mb-1">$2.8k</div>
                <div className="text-[10px] uppercase tracking-widest opacity-60 font-semibold font-sans">Avg. Local Rent</div>
              </div>
            </div>

            <div className="bg-white/10 h-32 rounded-2xl flex items-center justify-center border border-white/5 uppercase text-[10px] tracking-widest opacity-60">
              Mini Map View
            </div>
          </div>

          <div className="panel-natural bg-[#f0f0e8] border-none">
            <p className="text-xs font-serif italic text-natural-olive leading-relaxed">
              "Providing transparency and accurate information for a reliable digital marketplace."
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

const PropertyCard = ({ property, ...props }: { property: Property; [key: string]: any }) => {
  const [insight, setInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const { user } = useAuth();
  
  const handleBooking = async () => {
    if (!user) {
      alert("Please login to book properties.");
      return;
    }
    try {
      await api.post('/bookings', { propertyId: property.id });
      alert("Booking request sent successfully!");
    } catch (e) {
      alert("Failed to book property.");
    }
  };

  const generateAIInsight = async () => {
    setLoadingInsight(true);
    const text = await getPropertyInsights(property);
    setInsight(text);
    setLoadingInsight(false);
  };

  return (
    <motion.div 
      whileHover={{ y: -8 }}
      className="card-natural group"
    >
      <div className="aspect-[4/3] relative overflow-hidden">
        <img 
          src={property.images || `https://picsum.photos/seed/${property.id}/800/600`} 
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          referrerPolicy="no-referrer"
        />
        <div className="absolute top-6 left-6 bg-[#D4A373] text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest z-10 shadow-lg">
          {property.type}
        </div>
      </div>
      <div className="p-8 space-y-6">
        <div className="space-y-1">
          <div className="text-neutral-400 text-[10px] font-bold uppercase tracking-widest mb-1 flex items-center gap-2">
            <MapPin size={12} /> {property.location}
          </div>
          <h3 className="text-2xl font-bold text-natural-olive leading-tight">{property.title}</h3>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold text-natural-olive">${property.price.toLocaleString()}</span>
          <span className="text-neutral-400 text-sm font-serif italic">per month</span>
        </div>

        <div className="flex gap-2">
          <span className="bg-natural-bg px-3 py-1.5 rounded-full text-[10px] font-bold text-natural-olive uppercase tracking-wider">3 Beds</span>
          <span className="bg-natural-bg px-3 py-1.5 rounded-full text-[10px] font-bold text-natural-olive uppercase tracking-wider">2 Baths</span>
          {property.is_approved ? <span className="bg-[#f0f0e8] px-3 py-1.5 rounded-full text-[10px] font-bold text-natural-tan uppercase tracking-wider">Verified</span> : null}
        </div>
        
        <div className="pt-6 border-t border-natural-line flex items-center justify-between">
          <Button onClick={handleBooking} className="text-xs uppercase tracking-widest font-bold">Reserve Residence</Button>
          <button 
            onClick={generateAIInsight}
            disabled={loadingInsight}
            className="p-3 bg-natural-bg text-natural-olive rounded-full hover:bg-natural-olive hover:text-white transition-all disabled:opacity-50"
            title="Market Intelligence"
          >
            <TrendingUp size={20} className={loadingInsight ? 'animate-pulse' : ''} />
          </button>
        </div>
        
        {insight && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-4 p-4 bg-[#f8f8f4] text-neutral-600 text-sm italic font-serif leading-relaxed rounded-2xl border border-natural-line shadow-inner"
          >
            {insight}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      const { data } = await api.get('/dashboard');
      setData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) navigate('/');
    fetchData();
  }, [user]);

  if (loading) return <div className="p-12 text-center">Loading dashboard...</div>;

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-5xl font-bold text-natural-olive mb-1">Estate Management</h1>
          <p className="text-neutral-500 font-serif italic text-lg pr-4">Oversee your curated collection of residences and bookings.</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => setShowAddModal(true)} className="flex items-center gap-2">
            <Plus size={18} /> New Entry
          </Button>
          <Button variant="secondary" onClick={logout} className="flex items-center gap-2">
            <LogOut size={18} /> Disconnect
          </Button>
        </div>
      </div>

      {user?.role === 'admin' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Total Estates" value={data.stats.totalProperties.count} icon={<Home className="text-natural-olive" />} />
          <StatCard title="Active Patrons" value={data.stats.totalUsers.count} icon={<UserIcon className="text-natural-olive" />} />
          <StatCard title="Pending Review" value={data.stats.pendingApprovals.count} icon={<Clock className="text-natural-tan" />} color="bg-natural-olive text-white" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-natural-olive flex items-center gap-3"><Clock size={24} /> Journey Logs</h2>
            <div className="space-y-4">
              {data.bookings.map((booking: any) => (
                <div key={booking.id} className="panel-natural flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                  <div>
                    <h4 className="text-xl font-bold text-natural-olive">{booking.title}</h4>
                    <p className="text-sm text-neutral-500 font-serif italic">{booking.location}</p>
                  </div>
                  <span className={cn(
                    "px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest",
                    booking.status === 'pending' ? 'bg-natural-tan text-white' : 'bg-natural-olive text-white'
                  )}>
                    {booking.status}
                  </span>
                </div>
              ))}
              {data.bookings.length === 0 && <p className="text-neutral-400 font-serif italic p-8 border border-dashed border-natural-line rounded-3xl text-center">No current journeys found.</p>}
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-natural-olive flex items-center gap-3"><Layout size={24} /> Curated Listings</h2>
            <div className="space-y-4">
              {data.ownProperties.map((prop: Property) => (
                <div key={prop.id} className="panel-natural flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-6">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-natural-bg border border-natural-line p-1">
                      {prop.images ? <img src={prop.images} className="object-cover w-full h-full rounded-xl" referrerPolicy="no-referrer" /> : <div className="w-full h-full bg-neutral-200 rounded-xl" />}
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-natural-olive">{prop.title}</h4>
                      <p className="text-lg font-medium text-natural-tan">${prop.price}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                    {prop.is_approved ? (
                      <span className="text-natural-olive flex items-center gap-2 bg-neutral-50 px-3 py-1.5 rounded-full border border-natural-line"><CheckCircle size={14} /> Active</span>
                    ) : (
                      <span className="text-neutral-400 flex items-center gap-2 bg-neutral-50 px-3 py-1.5 rounded-full border border-natural-line"><Clock size={14} /> Under Review</span>
                    )}
                  </div>
                </div>
              ))}
              {data.ownProperties.length === 0 && <p className="text-neutral-400 font-serif italic p-8 border border-dashed border-natural-line rounded-3xl text-center">You haven't listed any estates yet.</p>}
            </div>
          </div>
        </div>
      )}

      <ListingModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onRefresh={fetchData} />
    </div>
  );
};

const StatCard = ({ title, value, icon, color = "bg-white" }: { title: string, value: number, icon: React.ReactNode, color?: string }) => (
  <div className={cn("p-10 rounded-[32px] border border-natural-line shadow-sm flex items-center justify-between", color)}>
    <div>
      <p className="text-neutral-500 text-[10px] uppercase tracking-widest font-bold mb-2">{title}</p>
      <h3 className="text-4xl font-bold text-natural-olive">{value}</h3>
    </div>
    <div className="w-14 h-14 rounded-2xl bg-natural-bg flex items-center justify-center border border-natural-line">
      {icon}
    </div>
  </div>
);

const ListingModal = ({ isOpen, onClose, onRefresh }: { isOpen: boolean, onClose: () => void, onRefresh: () => void }) => {
  const [formData, setFormData] = useState({
    title: '', description: '', price: '', location: '', type: 'Apartment', amenities: '', images: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/properties', formData);
      onRefresh();
      onClose();
    } catch (e) {
      alert("Failed to submit property.");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Register New Estate">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Title</label>
          <input required type="text" className="input-natural" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Price ($/mo)</label>
            <input required type="number" className="input-natural" value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Type</label>
            <select className="input-natural" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
              <option>Apartment</option>
              <option>Villa</option>
              <option>Office</option>
              <option>Condo</option>
            </select>
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Location</label>
          <input required type="text" className="input-natural" value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Description</label>
          <textarea className="input-natural h-32" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
        </div>
        <Button className="w-full py-5 mt-6 text-base uppercase tracking-widest font-bold shadow-xl">Submit Registry</Button>
      </form>
    </Modal>
  );
};

// --- App Root ---

export default function App() {
  const { user, login, register, logout, loading } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (authMode === 'login') await login(email, password);
      else await register(name, email, password);
      setShowAuthModal(false);
    } catch (e: any) {
      alert(e.response?.data?.error || "Auth failed");
    }
  };

  return (
    <Router>
      <div className="min-h-screen">
        {/* Navigation */}
        <nav className="fixed top-0 left-0 right-0 z-40 px-6 py-4">
          <div className="max-w-7xl mx-auto bg-white rounded-full px-10 py-4 flex items-center justify-between shadow-xl shadow-natural-olive/5 border border-natural-line">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-natural-olive text-white rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-natural-olive/20">
                H
              </div>
              <span className="text-2xl font-bold tracking-tight text-natural-olive font-serif">HouseHunt</span>
            </Link>

            <div className="hidden md:flex items-center gap-10">
              {['Explore', 'Post Property', 'My Rentals', 'Market Pulse'].map(link => (
                <Link key={link} to="/" className="text-sm text-neutral-500 font-semibold tracking-wide hover:text-natural-olive transition-colors underline-offset-8 hover:underline decoration-natural-tan decoration-2">{link}</Link>
              ))}
            </div>

            <div className="flex items-center gap-4">
              {user ? (
                <>
                  <Link to="/dashboard">
                    <Button variant="secondary" className="flex items-center gap-2">
                      <Layout size={18} /> Account
                    </Button>
                  </Link>
                  <div className="w-11 h-11 rounded-full bg-natural-bg border-2 border-natural-olive flex items-center justify-center font-bold text-natural-olive shadow-sm">
                    {user.name.charAt(0)}
                  </div>
                </>
              ) : (
                <Button onClick={() => setShowAuthModal(true)}>Establish Entry</Button>
              )}
            </div>
          </div>
        </nav>

        {/* Content */}
        <main className="max-w-7xl mx-auto px-6 pt-32 pb-20">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </main>

        <AuthModal 
          isOpen={showAuthModal} 
          onClose={() => setShowAuthModal(false)}
          mode={authMode}
          setMode={setAuthMode}
          onSubmit={handleAuth}
          name={name} setName={setName}
          email={email} setEmail={setEmail}
          password={password} setPassword={setPassword}
        />
      </div>
    </Router>
  );
}

const AuthModal = (props: any) => (
  <Modal isOpen={props.isOpen} onClose={props.onClose} title={props.mode === 'login' ? 'Authentic Entry' : 'New Journey'}>
    <form onSubmit={props.onSubmit} className="space-y-6">
      {props.mode === 'register' && (
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Full Identity</label>
          <input required type="text" className="input-natural" value={props.name} onChange={e => props.setName(e.target.value)} />
        </div>
      )}
      <div className="space-y-1.5">
        <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Electronic Mail</label>
        <input required type="email" className="input-natural" value={props.email} onChange={e => props.setEmail(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <label className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 ml-1">Safe Key</label>
        <input required type="password" underline-offset="0.2rem" className="input-natural" value={props.password} onChange={e => props.setPassword(e.target.value)} />
      </div>
      <Button className="w-full py-5 mt-8 text-base font-bold uppercase tracking-[0.2em] shadow-xl shadow-natural-olive/10">
        {props.mode === 'login' ? 'Validate' : 'Commence'}
      </Button>
      <p className="text-center text-sm text-neutral-500 mt-6 font-serif italic">
        {props.mode === 'login' ? "Not yet part of our circle? " : "Already established? "}
        <button type="button" onClick={() => props.setMode(props.mode === 'login' ? 'register' : 'login')} className="text-natural-olive font-bold hover:underline underline-offset-4">
          {props.mode === 'login' ? 'Initiate' : 'Establish'}
        </button>
      </p>
    </form>
  </Modal>
);
