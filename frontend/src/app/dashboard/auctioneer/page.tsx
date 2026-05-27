"use client";

import React, { useEffect, useState } from 'react';
import { Card, Button, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';

export default function AuctioneerDashboard() {
  const { user, token } = useAuth();
  const router = useRouter();
  
  const [pools, setPools] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  
  const [poolNumber, setPoolNumber] = useState(1);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [soldPrice, setSoldPrice] = useState('');
  
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (user && !['auctioneer', 'admin'].includes(user.role)) {
      router.push('/');
    }
  }, [user, router]);

  useEffect(() => {
    const s = io('http://localhost:8000', { path: '/ws/socket.io' });
    setSocket(s);
    
    s.on('player_selected', (data) => setCurrentPlayer(data));
    s.on('player_sold', () => {
      setCurrentPlayer(null);
      fetchStats();
      fetchTeams();
    });
    s.on('player_unsold', () => {
      setCurrentPlayer(null);
      fetchStats();
    });

    return () => { s.disconnect(); };
  }, []);

  const fetchInitialData = async () => {
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [poolsRes, teamsRes, playerRes] = await Promise.all([
        fetch('http://localhost:8000/auction/pools', { headers }),
        fetch('http://localhost:8000/teams', { headers }),
        fetch('http://localhost:8000/auction/current-player', { headers })
      ]);
      if (poolsRes.ok) setPools(await poolsRes.json());
      if (teamsRes.ok) setTeams(await teamsRes.json());
      if (playerRes.ok) {
        const p = await playerRes.json();
        if (p) setCurrentPlayer(p);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStats = async () => {
    const res = await fetch('http://localhost:8000/auction/stats', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setStats(await res.json());
  };
  
  const fetchTeams = async () => {
    const res = await fetch('http://localhost:8000/teams', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setTeams(await res.json());
  }

  useEffect(() => {
    if (token) {
      fetchInitialData();
      fetchStats();
    }
  }, [token]);

  const handleStartPool = async () => {
    try {
      await fetch('http://localhost:8000/auction/start-pool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ pool_number: Number(poolNumber) })
      });
      alert('Pool started');
    } catch (e) { console.error(e); }
  };

  const handleShuffle = async () => {
    try {
      const res = await fetch('http://localhost:8000/auction/shuffle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ pool_number: Number(poolNumber) })
      });
      if (res.ok) {
        setCurrentPlayer(await res.json());
      } else {
        const error = await res.json();
        alert(error.detail || 'Error shuffling player');
      }
    } catch (e) { console.error(e); }
  };

  const handleSold = async () => {
    if (!selectedTeam || !soldPrice) return alert("Select team and enter price");
    try {
      await fetch('http://localhost:8000/auction/mark-sold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ player_id: currentPlayer.player_id || currentPlayer.id, team_id: selectedTeam, sold_price: Number(soldPrice) })
      });
      setSoldPrice('');
      setSelectedTeam('');
    } catch (e) { console.error(e); }
  };

  const handleUnsold = async () => {
    try {
      await fetch('http://localhost:8000/auction/mark-unsold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ player_id: currentPlayer.player_id || currentPlayer.id })
      });
    } catch (e) { console.error(e); }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 0' }}>
      <h1 className="text-gradient" style={{ marginBottom: '2rem' }}>Auctioneer Control Center</h1>
      
      <div className="grid-cols-2" style={{ marginBottom: '2rem', gap: '2rem', gridTemplateColumns: '1fr 2fr' }}>
        <Card className="glass">
          <h2 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>Pool Control</h2>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
            <Input 
              type="number" 
              value={poolNumber} 
              onChange={e => setPoolNumber(Number(e.target.value))} 
              placeholder="Pool Num"
              style={{ flex: 1 }}
            />
            <Button onClick={handleStartPool}>Start Pool</Button>
          </div>
          <Button variant="outline" className="w-full" onClick={handleShuffle} disabled={!!currentPlayer} style={{ width: '100%' }}>
            Shuffle Next Player
          </Button>
        </Card>
        
        <Card className="glass">
          <h2 style={{ marginBottom: '1rem', color: 'var(--secondary)' }}>Current Player</h2>
          {currentPlayer ? (
            <div>
              <h3 style={{ fontSize: '1.5rem', margin: 0 }}>{currentPlayer.full_name}</h3>
              <p style={{ color: 'var(--text-muted)' }}>{currentPlayer.department} | Base Price: ₹{currentPlayer.base_price}</p>
              
              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                <select 
                  value={selectedTeam} 
                  onChange={e => setSelectedTeam(e.target.value)}
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                >
                  <option value="">Select Team...</option>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.team_name} (₹{t.purse_remaining})</option>)}
                </select>
                <Input 
                  type="number" 
                  value={soldPrice} 
                  onChange={e => setSoldPrice(e.target.value)} 
                  placeholder="Sold Price" 
                  style={{ flex: 1 }}
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <Button onClick={handleSold} style={{ flex: 1, background: 'var(--primary)', color: 'black' }}>Mark Sold</Button>
                <Button onClick={handleUnsold} variant="outline" style={{ flex: 1, borderColor: 'var(--danger)', color: 'var(--danger)' }}>Mark Unsold</Button>
              </div>
            </div>
          ) : (
            <div style={{ height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No player currently being auctioned. Click "Shuffle Next Player".
            </div>
          )}
        </Card>
      </div>

      {stats && (
        <Card className="glass">
          <h2 style={{ marginBottom: '1rem' }}>Auction Stats</h2>
          <div className="grid-cols-4">
            <div>
              <p style={{ color: 'var(--text-muted)' }}>Total</p>
              <h3>{stats.total_in_auction}</h3>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)' }}>Sold</p>
              <h3 style={{ color: 'var(--primary)' }}>{stats.sold}</h3>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)' }}>Unsold</p>
              <h3 style={{ color: 'var(--danger)' }}>{stats.unsold}</h3>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)' }}>Remaining</p>
              <h3>{stats.remaining_in_pool}</h3>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
