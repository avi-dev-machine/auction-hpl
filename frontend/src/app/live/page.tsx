"use client";

import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui';
import { io, Socket } from 'socket.io-client';

export default function LiveAuction() {
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    fetchData();

    const s = io('http://localhost:8000', { path: '/ws/socket.io' });
    setSocket(s);
    
    s.on('player_selected', (data) => setCurrentPlayer(data));
    s.on('player_sold', (data) => {
      setCurrentPlayer(null);
      setEvents(prev => [{ ...data, event_type: 'sold' }, ...prev].slice(0, 10)); // Keep last 10
    });
    s.on('player_unsold', (data) => {
      setCurrentPlayer(null);
      setEvents(prev => [{ ...data, event_type: 'unsold' }, ...prev].slice(0, 10));
    });

    return () => { s.disconnect(); };
  }, []);

  const fetchData = async () => {
    try {
      const [playerRes, eventsRes] = await Promise.all([
        fetch('http://localhost:8000/auction/current-player'),
        fetch('http://localhost:8000/auction/events?limit=10')
      ]);
      if (playerRes.ok) setCurrentPlayer(await playerRes.json());
      if (eventsRes.ok) setEvents(await eventsRes.json());
    } catch (e) { console.error(e); }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 0', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <h1 className="text-gradient" style={{ textAlign: 'center', marginBottom: '3rem' }}>Live Auction</h1>
      
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {currentPlayer ? (
          <Card className="glass animate-slide-up" style={{ width: '100%', maxWidth: '600px', textAlign: 'center', padding: '3rem' }}>
            <div style={{ color: 'var(--primary)', fontWeight: 'bold', letterSpacing: '2px', marginBottom: '1rem', textTransform: 'uppercase' }}>
              Currently Auctioning
            </div>
            <h2 style={{ fontSize: '3rem', margin: '0 0 1rem 0' }}>{currentPlayer.full_name}</h2>
            <div style={{ fontSize: '1.2rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
              {currentPlayer.department} | {currentPlayer.pref_position_1}
            </div>
            <div style={{ display: 'inline-block', background: 'rgba(255,255,255,0.1)', padding: '1rem 2rem', borderRadius: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Base Price</span>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'white' }}>₹{currentPlayer.base_price}</div>
            </div>
          </Card>
        ) : (
          <Card className="glass animate-pulse" style={{ width: '100%', maxWidth: '600px', textAlign: 'center', padding: '3rem', border: '1px dashed rgba(255,255,255,0.2)' }}>
            <h2 style={{ color: 'var(--text-muted)' }}>Waiting for next player...</h2>
          </Card>
        )}
      </div>

      <div style={{ marginTop: '4rem' }}>
        <h3 style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Recent Activity</h3>
        <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
          {events.map((ev, idx) => (
            <Card key={ev.id || idx} className="glass" style={{ minWidth: '250px', flexShrink: 0, borderLeft: `4px solid ${ev.event_type === 'sold' ? 'var(--primary)' : 'var(--danger)'}` }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>{ev.event_type}</div>
              <h4 style={{ margin: '0 0 0.5rem 0' }}>{ev.full_name || ev.player?.full_name || 'Player'}</h4>
              {ev.event_type === 'sold' && (
                <div style={{ color: 'var(--primary)', fontWeight: 'bold' }}>
                  ₹{ev.sold_price} → {ev.team_name || ev.captain?.team_name || 'Team'}
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
