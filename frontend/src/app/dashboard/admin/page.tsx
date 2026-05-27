"use client";

import React, { useEffect, useState } from 'react';
import { Card, Button, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function AdminDashboard() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<any>(null);
  const [pendingPlayers, setPendingPlayers] = useState<any[]>([]);
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Pool Assignment State
  const [assignPoolData, setAssignPoolData] = useState<{ [key: string]: { pool_number: string; base_price: string } }>({});

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/');
    }
  }, [user, router]);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const [analyticsRes, pendingRes, allRes] = await Promise.all([
        fetch('http://localhost:8000/admin/analytics', { headers }),
        fetch('http://localhost:8000/admin/players/pending', { headers }),
        fetch('http://localhost:8000/admin/players', { headers })
      ]);

      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
      if (pendingRes.ok) setPendingPlayers(await pendingRes.json());
      if (allRes.ok) setAllPlayers(await allRes.json());
      
    } catch (err) {
      console.error('Failed to fetch admin data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleVerify = async (playerId: string) => {
    try {
      const res = await fetch('http://localhost:8000/admin/verify-player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ player_id: playerId })
      });
      if (res.ok) fetchData();
      else alert('Verification failed');
    } catch (err) {
      console.error(err);
    }
  };

  const handleReject = async (playerId: string) => {
    if (!confirm("Are you sure you want to reject this player?")) return;
    try {
      const res = await fetch('http://localhost:8000/admin/reject-player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ player_id: playerId })
      });
      if (res.ok) fetchData();
      else alert('Reject failed');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignPool = async (playerId: string) => {
    const data = assignPoolData[playerId];
    if (!data?.pool_number || !data?.base_price) {
      alert("Please enter Pool Number and Base Price");
      return;
    }

    try {
      const res = await fetch('http://localhost:8000/admin/assign-pool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ 
          player_id: playerId, 
          pool_number: parseInt(data.pool_number), 
          base_price: parseInt(data.base_price) 
        })
      });
      if (res.ok) {
        alert("Pool Assigned Successfully");
        fetchData();
      } else {
        alert('Assign pool failed');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePoolChange = (playerId: string, field: string, value: string) => {
    setAssignPoolData(prev => ({
      ...prev,
      [playerId]: { ...prev[playerId], [field]: value }
    }));
  };

  if (loading) {
    return <div className="container flex-center" style={{ minHeight: '100vh' }}>Loading...</div>;
  }

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 0' }}>
      <h1 className="text-gradient" style={{ marginBottom: '2rem', fontSize: '2.5rem' }}>Admin Control Center</h1>
      
      {analytics && (
        <div className="grid-cols-3" style={{ marginBottom: '3rem' }}>
          <Card className="glass">
            <h3 style={{ color: 'var(--text-muted)' }}>Total Registrations</h3>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>{analytics.total_registrations}</div>
          </Card>
          <Card className="glass">
            <h3 style={{ color: 'var(--text-muted)' }}>Verified Players</h3>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--secondary)' }}>{analytics.verified_players}</div>
          </Card>
          <Card className="glass">
            <h3 style={{ color: 'var(--text-muted)' }}>Amount Collected</h3>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--warning)' }}>₹{analytics.total_amount_collected}</div>
          </Card>
        </div>
      )}

      <h2 style={{ marginBottom: '1.5rem', color: 'var(--text)' }}>Pending Verifications</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '3rem' }}>
        {pendingPlayers.length === 0 ? (
          <Card className="glass"><p style={{ color: 'var(--text-muted)' }}>No pending players.</p></Card>
        ) : (
          pendingPlayers.map(player => (
            <Card key={player.id} className="glass" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                {player.payment_screenshot && (
                  <div style={{ width: '80px', height: '80px', borderRadius: '8px', overflow: 'hidden' }}>
                    <a href={player.payment_screenshot} target="_blank" rel="noopener noreferrer">
                      <img src={player.payment_screenshot} alt="Screenshot" style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }} />
                    </a>
                  </div>
                )}
                <div>
                  <h3 style={{ margin: 0, color: 'var(--text)', fontSize: '1.25rem' }}>{player.full_name}</h3>
                  <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{player.email} | {player.phone}</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <Button onClick={() => handleVerify(player.id)}>Verify</Button>
                <Button variant="danger" onClick={() => handleReject(player.id)}>Reject</Button>
              </div>
            </Card>
          ))
        )}
      </div>

      <h2 style={{ marginBottom: '1.5rem', color: 'var(--text)' }}>Player Management Table</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', overflow: 'hidden' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.05)', textAlign: 'left' }}>
              <th style={{ padding: '1rem' }}>Name</th>
              <th style={{ padding: '1rem' }}>Department</th>
              <th style={{ padding: '1rem' }}>Positions</th>
              <th style={{ padding: '1rem' }}>Status</th>
              <th style={{ padding: '1rem' }}>Assign Pool</th>
            </tr>
          </thead>
          <tbody>
            {allPlayers.map(player => (
              <tr key={player.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '1rem' }}>{player.full_name}</td>
                <td style={{ padding: '1rem' }}>{player.department || '-'}</td>
                <td style={{ padding: '1rem' }}>{[player.pref_position_1, player.pref_position_2].filter(Boolean).join(', ') || '-'}</td>
                <td style={{ padding: '1rem' }}>
                  <span style={{ 
                    padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem',
                    background: player.payment_verified ? 'rgba(0, 255, 136, 0.1)' : 'rgba(255, 51, 102, 0.1)',
                    color: player.payment_verified ? 'var(--secondary)' : 'var(--danger)'
                  }}>
                    {player.payment_verified ? player.auction_status : 'Pending Payment'}
                  </span>
                </td>
                <td style={{ padding: '1rem' }}>
                  {player.payment_verified && player.auction_status === 'pending' ? (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input 
                        type="number" 
                        placeholder="Pool #" 
                        className="input-field" 
                        style={{ width: '70px', padding: '0.5rem' }}
                        value={assignPoolData[player.id]?.pool_number || ''}
                        onChange={(e) => handlePoolChange(player.id, 'pool_number', e.target.value)}
                      />
                      <input 
                        type="number" 
                        placeholder="₹ Base" 
                        className="input-field" 
                        style={{ width: '90px', padding: '0.5rem' }}
                        value={assignPoolData[player.id]?.base_price || ''}
                        onChange={(e) => handlePoolChange(player.id, 'base_price', e.target.value)}
                      />
                      <Button variant="secondary" onClick={() => handleAssignPool(player.id)} style={{ padding: '0.5rem 1rem' }}>Assign</Button>
                    </div>
                  ) : player.current_pool ? (
                    <span style={{ color: 'var(--text-muted)' }}>Pool {player.current_pool} (₹{player.base_price})</span>
                  ) : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
