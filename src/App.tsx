/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Car, 
  Clock, 
  Plus, 
  Search, 
  LogOut, 
  LayoutDashboard, 
  History, 
  Settings,
  TrendingUp,
  Users,
  DollarSign,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ParkingEntry {
  id: number;
  license_plate: string;
  vehicle_type: string;
  entry_time: string;
  status: 'active' | 'completed';
}

interface Stats {
  activeCount: number;
  totalToday: number;
  revenueToday: number;
}

export default function App() {
  const [activeEntries, setActiveEntries] = useState<ParkingEntry[]>([]);
  const [stats, setStats] = useState<Stats>({ activeCount: 0, totalToday: 0, revenueToday: 0 });
  const [licensePlate, setLicensePlate] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = async () => {
    try {
      const [entriesRes, statsRes] = await Promise.all([
        fetch('/api/parking/active'),
        fetch('/api/parking/stats')
      ]);
      const entriesData = await entriesRes.json();
      const statsData = await statsRes.json();
      setActiveEntries(entriesData);
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const handleEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licensePlate) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/parking/entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licensePlate, vehicleType }),
      });
      if (res.ok) {
        setLicensePlate('');
        fetchData();
      }
    } catch (error) {
      console.error('Error adding entry:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExit = async (id: number) => {
    try {
      const res = await fetch('/api/parking/exit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error processing exit:', error);
    }
  };

  const filteredEntries = activeEntries.filter(entry => 
    entry.license_plate.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-zinc-50 flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-200 bg-white flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center">
            <Car className="text-white w-6 h-6" />
          </div>
          <span className="font-bold text-xl tracking-tight">ParkFlow</span>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          <NavItem icon={<LayoutDashboard size={20} />} label="Dashboard" active />
          <NavItem icon={<History size={20} />} label="History" />
          <NavItem icon={<Users size={20} />} label="Staff" />
          <NavItem icon={<Settings size={20} />} label="Settings" />
        </nav>

        <div className="p-4 border-t border-zinc-100">
          <div className="bg-zinc-50 rounded-xl p-4">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">System Status</p>
            <div className="flex items-center gap-2 text-emerald-600">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium">All Systems Operational</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="h-20 border-bottom border-zinc-200 bg-white px-8 flex items-center justify-between sticky top-0 z-10">
          <h1 className="text-2xl font-semibold text-zinc-900">Parking Dashboard</h1>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input 
                type="text" 
                placeholder="Search license plate..." 
                className="pl-10 pr-4 py-2 bg-zinc-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none w-64 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-lg transition-colors">
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard 
              title="Active Vehicles" 
              value={stats.activeCount} 
              icon={<Car className="text-blue-600" />} 
              trend="+2 from last hour"
              color="blue"
            />
            <StatCard 
              title="Total Entries Today" 
              value={stats.totalToday} 
              icon={<TrendingUp className="text-emerald-600" />} 
              trend="15% increase"
              color="emerald"
            />
            <StatCard 
              title="Today's Revenue" 
              value={`$${stats.revenueToday.toFixed(2)}`} 
              icon={<DollarSign className="text-amber-600" />} 
              trend="Target: $500"
              color="amber"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Entry Form */}
            <div className="lg:col-span-1">
              <div className="glass-card p-6 sticky top-28">
                <div className="flex items-center gap-2 mb-6">
                  <div className="p-2 bg-zinc-900 rounded-lg">
                    <Plus className="text-white" size={20} />
                  </div>
                  <h2 className="font-semibold text-lg">New Entry</h2>
                </div>

                <form onSubmit={handleEntry} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">License Plate</label>
                    <input 
                      type="text" 
                      required
                      placeholder="ABC-1234"
                      className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-all uppercase font-mono"
                      value={licensePlate}
                      onChange={(e) => setLicensePlate(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Vehicle Type</label>
                    <select 
                      className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-all"
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                    >
                      <option>Car</option>
                      <option>Motorcycle</option>
                      <option>Truck</option>
                      <option>SUV</option>
                    </select>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full bg-zinc-900 text-white py-3 rounded-xl font-medium hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? 'Processing...' : (
                      <>
                        <CheckCircle2 size={18} />
                        Register Entry
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-6 p-4 bg-amber-50 rounded-xl border border-amber-100 flex gap-3">
                  <AlertCircle className="text-amber-600 shrink-0" size={20} />
                  <p className="text-xs text-amber-800 leading-relaxed">
                    Ensure the license plate is clearly visible and matches the vehicle registration before confirming entry.
                  </p>
                </div>
              </div>
            </div>

            {/* Active Vehicles List */}
            <div className="lg:col-span-2">
              <div className="glass-card overflow-hidden">
                <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                  <h2 className="font-semibold text-lg">Currently Parked</h2>
                  <span className="px-3 py-1 bg-zinc-100 text-zinc-600 text-xs font-bold rounded-full uppercase tracking-wider">
                    {filteredEntries.length} Vehicles
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-zinc-50/50">
                        <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">License Plate</th>
                        <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Entry Time</th>
                        <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      <AnimatePresence mode="popLayout">
                        {filteredEntries.map((entry) => (
                          <motion.tr 
                            key={entry.id}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="hover:bg-zinc-50/80 transition-colors group"
                          >
                            <td className="px-6 py-4">
                              <span className="font-mono font-bold text-zinc-900 bg-zinc-100 px-2 py-1 rounded border border-zinc-200">
                                {entry.license_plate}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <VehicleIcon type={entry.vehicle_type} />
                                <span className="text-sm text-zinc-600">{entry.vehicle_type}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2 text-sm text-zinc-500">
                                <Clock size={14} />
                                {new Date(entry.entry_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button 
                                onClick={() => handleExit(entry.id)}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-100 text-zinc-900 text-sm font-medium rounded-lg hover:bg-zinc-900 hover:text-white transition-all"
                              >
                                <LogOut size={16} />
                                Checkout
                              </button>
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                      {filteredEntries.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center text-zinc-400 italic">
                            No active vehicles found matching your search.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <a 
      href="#" 
      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        active 
          ? 'bg-zinc-900 text-white shadow-lg shadow-zinc-200' 
          : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </a>
  );
}

function StatCard({ title, value, icon, trend, color }: { title: string, value: string | number, icon: React.ReactNode, trend: string, color: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50',
    emerald: 'bg-emerald-50',
    amber: 'bg-amber-50'
  };

  return (
    <div className="glass-card p-6">
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          {icon}
        </div>
        <span className="text-xs font-medium text-zinc-400">{trend}</span>
      </div>
      <div>
        <p className="text-sm font-medium text-zinc-500 mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-zinc-900">{value}</h3>
      </div>
    </div>
  );
}

function VehicleIcon({ type }: { type: string }) {
  switch (type.toLowerCase()) {
    case 'motorcycle': return <div className="w-2 h-2 rounded-full bg-amber-500" />;
    case 'truck': return <div className="w-2 h-2 rounded-full bg-red-500" />;
    case 'suv': return <div className="w-2 h-2 rounded-full bg-blue-500" />;
    default: return <div className="w-2 h-2 rounded-full bg-zinc-400" />;
  }
}
