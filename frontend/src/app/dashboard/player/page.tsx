"use client";

import React, { useEffect, useState } from 'react';
import { Card, Loader } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import io from 'socket.io-client';

export default function PlayerDashboard() {
  const { user, token } = useAuth();
  const [player, setPlayer] = useState<any>(null);
  const [team, setTeam] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const res = await fetch('http://localhost:8000/players/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPlayer(data);
        
        if (data.sold_to_team) {
          fetchTeam(data.sold_to_team);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeam = async (teamId: string) => {
    try {
      const res = await fetch(`http://localhost:8000/teams/${teamId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTeam(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) fetchProfile();
  }, [token]);

  useEffect(() => {
    if (!player) return;

    const socket = io('http://localhost:8000', { path: '/ws/socket.io' });
    
    // Listen to personal updates
    socket.emit('join', `player_${player.id}`);
    socket.emit('join', 'auction');

    socket.on('player_sold', (data) => {
      if (data.player_id === player.id) {
        setPlayer((p: any) => ({ ...p, auction_status: 'sold', sold_to_team: data.team_id, sold_price: data.sold_price }));
        fetchTeam(data.team_id);
      }
    });

    socket.on('player_unsold', (data) => {
      if (data.player_id === player.id) {
        setPlayer((p: any) => ({ ...p, auction_status: 'unsold' }));
      }
    });

    socket.on('player_verified', (data) => {
      if (data.player_id === player.id) {
        setPlayer((p: any) => ({ ...p, payment_verified: true }));
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [player?.id]);

  if (loading) return <Loader />;
  if (!player) return <div className="container flex-center" style={{ minHeight: '80vh' }}>Failed to load profile.</div>;

  if (!player.payment_verified) {
    return (
      <div className="container flex-center" style={{ minHeight: '80vh', padding: '2rem' }}>
        <Card style={{ textAlign: 'center', maxWidth: '500px' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>Verification Pending</h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Your payment is currently being verified by an Admin. You will gain full access to your dashboard once approved.
          </p>
        </Card>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'sold': return '#00ff88';
      case 'unsold': return '#ff3366';
      case 'currently_auctioning': return '#00d2ff';
      case 'in_pool': return '#ffaa00';
      default: return 'var(--text-muted)';
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 0' }}>
      <h1 className="text-gradient" style={{ fontSize: '2.5rem', marginBottom: '2rem', textAlign: 'center' }}>Player Dashboard</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--surface)', overflow: 'hidden' }}>
              <img src={player.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.id}`} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.5rem' }}>{player.full_name}</h2>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{player.department} • {player.year_of_study}</div>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {[player.pref_position_1, player.pref_position_2, player.pref_position_3].filter(Boolean).map((pos, i) => (
              <span key={i} style={{ padding: '0.25rem 0.75rem', background: 'rgba(0, 210, 255, 0.1)', color: 'var(--secondary)', borderRadius: '20px', fontSize: '0.85rem' }}>
                {pos}
              </span>
            ))}
          </div>

          {player.about && (
            <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' }}>
              <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>About Me</h3>
              <p style={{ fontSize: '0.9rem', lineHeight: '1.5' }}>{player.about}</p>
            </div>
          )}
        </Card>

        <Card>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', color: 'var(--text-muted)' }}>Auction Status</h2>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
            <div style={{ 
              width: '15px', height: '15px', borderRadius: '50%', 
              background: getStatusColor(player.auction_status),
              boxShadow: `0 0 10px ${getStatusColor(player.auction_status)}`
            }} className={player.auction_status === 'currently_auctioning' ? 'animate-pulse' : ''} />
            <span style={{ fontSize: '1.5rem', textTransform: 'uppercase', letterSpacing: '2px', color: getStatusColor(player.auction_status) }}>
              {player.auction_status.replace('_', ' ')}
            </span>
          </div>

          {player.auction_status === 'sold' && team && (
            <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(0, 255, 136, 0.05)', borderRadius: '12px', border: '1px solid rgba(0, 255, 136, 0.2)' }}>
              <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase' }}>Sold To</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                  {team.logo_url && <img src={team.logo_url} alt={team.team_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                </div>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{team.team_name}</div>
                  <div style={{ color: 'var(--primary)', fontSize: '1.25rem', marginTop: '0.25rem' }}>₹{player.sold_price}</div>
                </div>
              </div>
            </div>
          )}

          {player.auction_status === 'in_pool' && (
            <div style={{ marginTop: '2rem' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Base Price</div>
              <div style={{ fontSize: '1.5rem' }}>₹{player.base_price}</div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
