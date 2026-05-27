"use client";

import React, { useEffect, useState } from 'react';
import { Card, Button, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { CldUploadWidget } from 'next-cloudinary';

export default function CaptainDashboard() {
  const { user, token } = useAuth();
  const router = useRouter();
  
  const [team, setTeam] = useState<any>(null);
  const [squad, setSquad] = useState<any[]>([]);
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);

  const [teamNameInput, setTeamNameInput] = useState('');

  useEffect(() => {
    if (user && user.role !== 'captain' && user.role !== 'manager') {
      router.push('/');
    }
  }, [user, router]);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const teamRes = await fetch('http://localhost:8000/teams/my/team', { headers });
      if (teamRes.ok) {
        const teamData = await teamRes.json();
        setTeam(teamData);
        setTeamNameInput(teamData.team_name);
        
        const squadRes = await fetch(`http://localhost:8000/teams/${teamData.id}/players`, { headers });
        if (squadRes.ok) setSquad(await squadRes.json());
      }

      const playersRes = await fetch('http://localhost:8000/players', { headers });
      if (playersRes.ok) setAllPlayers(await playersRes.json());
      
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  useEffect(() => {
    const s = io('http://localhost:8000', { path: '/ws/socket.io' });
    setSocket(s);

    s.on('player_sold', (data) => {
      fetchData(); // Refresh everything
    });
    
    s.on('team_updated', (data) => {
      if (team && data.team_id === team.id) fetchData();
    });

    return () => { s.disconnect(); };
  }, [team?.id]);

  const updateTeamName = async () => {
    try {
      const res = await fetch('http://localhost:8000/teams/my/team', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ team_name: teamNameInput })
      });
      if (res.ok) {
        alert("Team Name Updated");
        fetchData();
      } else {
        alert("Update Failed");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateLogoUrl = async (url: string) => {
    try {
      const res = await fetch('http://localhost:8000/teams/my/team', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ logo_url: url })
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="container flex-center" style={{ minHeight: '100vh' }}>Loading...</div>;
  if (!team) return <div className="container" style={{ padding: '2rem 0' }}>No team assigned yet.</div>;

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 0' }}>
      
      {/* HEADER & PURSE */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3rem', flexWrap: 'wrap', gap: '2rem' }}>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <div style={{ width: '100px', height: '100px', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
            {team.logo_url ? (
              <img src={team.logo_url} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No Logo</div>
            )}
          </div>
          <div>
            <h1 className="text-gradient" style={{ margin: 0, fontSize: '2.5rem' }}>{team.team_name}</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Role: <span style={{ textTransform: 'capitalize', color: 'var(--primary)' }}>{user?.role}</span></p>
          </div>
        </div>
        
        <Card className="glass" style={{ padding: '1.5rem 2.5rem', background: 'rgba(0, 255, 136, 0.05)', borderColor: 'rgba(0, 255, 136, 0.2)' }}>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Purse Remaining</p>
          <h2 style={{ margin: 0, color: 'var(--primary)', fontSize: '2.5rem' }}>₹{team.purse_remaining}</h2>
        </Card>
      </div>

      {/* TEAM EDITING (MANAGER ONLY) */}
      {user?.role === 'manager' && (
        <Card className="glass" style={{ marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Manager Controls: Edit Team</h2>
          <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '300px', display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
              <div style={{ flex: 1 }}>
                <Input label="Team Name" type="text" value={teamNameInput} onChange={(e) => setTeamNameInput(e.target.value)} />
              </div>
              <Button onClick={updateTeamName} style={{ marginBottom: '1rem' }}>Save Name</Button>
            </div>
            <div style={{ flex: 1, minWidth: '300px' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Team Logo</label>
              <CldUploadWidget
                  uploadPreset="hpl_frontend_upload"
                  onSuccess={(result: any) => updateLogoUrl(result.info.secure_url)}
                  options={{ maxImageFileSize: 5000000, clientAllowedFormats: ['images'], sources: ['local', 'camera'] }}
              >
                {({ open }) => (
                  <Button variant="outline" onClick={() => open()} style={{ width: '100%' }}>Upload New Logo</Button>
                )}
              </CldUploadWidget>
            </div>
          </div>
        </Card>
      )}

      {/* SQUAD SECTION */}
      <h2 style={{ marginBottom: '1.5rem', fontSize: '1.8rem' }}>Current Squad ({squad.length}/15)</h2>
      <div className="grid-cols-3" style={{ marginBottom: '4rem' }}>
        {squad.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No players bought yet.</p>
        ) : (
          squad.map(player => (
            <Card key={player.id} className="glass" style={{ position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, right: 0, background: 'var(--primary)', color: '#000', padding: '0.25rem 0.75rem', borderBottomLeftRadius: '12px', fontWeight: 'bold' }}>
                ₹{player.sold_price}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                <img src={player.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.id}`} alt="Avatar" style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />
                <div>
                  <h3 style={{ margin: 0 }}>{player.full_name}</h3>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>{player.department} • Year {player.year_of_study}</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {[player.pref_position_1, player.pref_position_2].filter(Boolean).map((pos, i) => (
                  <span key={i} style={{ background: 'rgba(0, 210, 255, 0.1)', color: 'var(--secondary)', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem' }}>{pos}</span>
                ))}
              </div>
            </Card>
          ))
        )}
      </div>

      {/* PLAYER DATABASE */}
      <h2 style={{ marginBottom: '1.5rem', fontSize: '1.8rem' }}>Player Database</h2>
      <div style={{ overflowX: 'auto', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.05)', textAlign: 'left' }}>
              <th style={{ padding: '1rem' }}>Player</th>
              <th style={{ padding: '1rem' }}>Info</th>
              <th style={{ padding: '1rem' }}>Positions</th>
              <th style={{ padding: '1rem' }}>Status</th>
              <th style={{ padding: '1rem' }}>Price</th>
            </tr>
          </thead>
          <tbody>
            {allPlayers.filter(p => p.payment_verified).map(player => (
              <tr key={player.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img src={player.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.id}`} alt="Avatar" style={{ width: '35px', height: '35px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />
                  <span style={{ fontWeight: '500' }}>{player.full_name}</span>
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{player.department} (Y{player.year_of_study})</td>
                <td style={{ padding: '1rem' }}>{[player.pref_position_1, player.pref_position_2].filter(Boolean).join(', ') || '-'}</td>
                <td style={{ padding: '1rem' }}>
                  <span style={{ 
                    padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', textTransform: 'uppercase',
                    background: player.auction_status === 'sold' ? 'rgba(0, 255, 136, 0.1)' : player.auction_status === 'unsold' ? 'rgba(255, 51, 102, 0.1)' : 'rgba(255, 170, 0, 0.1)',
                    color: player.auction_status === 'sold' ? 'var(--secondary)' : player.auction_status === 'unsold' ? 'var(--danger)' : '#ffaa00'
                  }}>
                    {player.auction_status.replace('_', ' ')}
                  </span>
                </td>
                <td style={{ padding: '1rem', fontWeight: 'bold' }}>
                  {player.auction_status === 'sold' ? `₹${player.sold_price}` : `₹${player.base_price || '-'}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
    </div>
  );
}
