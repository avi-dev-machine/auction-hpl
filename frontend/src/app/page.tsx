"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button, Card } from '@/components/ui';

const COUNTDOWN_TARGET = new Date('2026-06-06T00:00:00').getTime();

export default function LandingPage() {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const distance = COUNTDOWN_TARGET - now;
      if (distance < 0) return;
      
      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000)
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <main style={{ minHeight: '100vh', paddingBottom: '5rem', overflowX: 'hidden' }}>
      
      {/* HERO SECTION */}
      <div className="container flex-center animate-fade-in" style={{ minHeight: '90vh', flexDirection: 'column', textAlign: 'center', position: 'relative' }}>
        
        {/* Background glow effects */}
        <div style={{ position: 'absolute', top: '20%', left: '10%', width: '300px', height: '300px', background: 'var(--primary)', filter: 'blur(150px)', opacity: 0.3, zIndex: -1 }}></div>
        <div style={{ position: 'absolute', bottom: '20%', right: '10%', width: '300px', height: '300px', background: 'var(--secondary)', filter: 'blur(150px)', opacity: 0.3, zIndex: -1 }}></div>

        <div style={{ maxWidth: '900px' }}>
          <div className="animate-slide-up" style={{ display: 'inline-block', padding: '0.5rem 1.5rem', border: '1px solid var(--secondary)', borderRadius: '30px', color: 'var(--secondary)', marginBottom: '2rem', letterSpacing: '2px', textTransform: 'uppercase', fontSize: '0.8rem', background: 'rgba(0, 210, 255, 0.1)' }}>
            The Ultimate Cricketing Showdown
          </div>
          
          <h1 className="text-gradient animate-slide-up" style={{ marginBottom: '1.5rem', fontSize: 'clamp(3rem, 8vw, 5.5rem)', lineHeight: '1.1', textTransform: 'uppercase', letterSpacing: '-2px' }}>
            Heritage Premier League <span style={{ color: '#fff', WebkitTextFillColor: '#fff', textShadow: '0 0 20px rgba(255,255,255,0.5)' }}>2026</span>
          </h1>
          
          <p className="animate-slide-up" style={{ color: 'var(--text-muted)', fontSize: '1.25rem', marginBottom: '3rem', animationDelay: '0.2s', animationFillMode: 'both', maxWidth: '600px', margin: '0 auto 3rem auto' }}>
            Experience the most electrifying campus cricket auction. Register as a player, get drafted by top teams, and fight for glory.
          </p>

          <div className="animate-slide-up flex-center" style={{ gap: '1.5rem', animationDelay: '0.4s', animationFillMode: 'both', flexWrap: 'wrap' }}>
            <Link href="/auth/register">
              <Button style={{ padding: '1.2rem 3rem', fontSize: '1.2rem', textTransform: 'uppercase', letterSpacing: '1px', boxShadow: '0 0 20px rgba(255, 51, 102, 0.4)' }}>Join the Draft</Button>
            </Link>
            <Link href="/live">
              <Button variant="outline" style={{ padding: '1.2rem 3rem', fontSize: '1.2rem', borderColor: 'var(--secondary)', color: 'var(--secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                <span style={{ display: 'inline-block', width: '10px', height: '10px', background: 'var(--secondary)', borderRadius: '50%', marginRight: '10px', boxShadow: '0 0 10px var(--secondary)' }} className="animate-pulse"></span>
                Watch Live
              </Button>
            </Link>
          </div>
        </div>

        {/* COUNTDOWN TIMER */}
        <div className="glass animate-slide-up" style={{ marginTop: '5rem', padding: '2rem 4rem', borderRadius: '24px', animationDelay: '0.6s', animationFillMode: 'both', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '3px', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Auction Begins In</h3>
          <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center' }}>
            {[['Days', timeLeft.days], ['Hours', timeLeft.hours], ['Mins', timeLeft.minutes], ['Secs', timeLeft.seconds]].map(([label, value]) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3.5rem', fontWeight: 'bold', color: 'var(--primary)', lineHeight: 1, fontFamily: 'monospace' }}>
                  {String(value).padStart(2, '0')}
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '0.5rem' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TOURNAMENT DETAILS */}
      <div className="container" style={{ marginTop: '5rem' }}>
        <h2 className="text-gradient" style={{ textAlign: 'center', fontSize: '3rem', marginBottom: '4rem', textTransform: 'uppercase' }}>Tournament Format</h2>
        <div className="grid-cols-3" style={{ gap: '2rem' }}>
          <Card className="glass" style={{ padding: '2.5rem', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', fontSize: '8rem', color: 'rgba(255,255,255,0.02)', fontWeight: 'bold', lineHeight: 1 }}>1</div>
            <h3 style={{ color: 'var(--secondary)', fontSize: '1.5rem', marginBottom: '1rem' }}>Registration Phase</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>Players sign up and pay a base registration fee. Admins verify payments and assign players to specific auction pools based on skill sets.</p>
          </Card>
          <Card className="glass" style={{ padding: '2.5rem', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', fontSize: '8rem', color: 'rgba(255,255,255,0.02)', fontWeight: 'bold', lineHeight: 1 }}>2</div>
            <h3 style={{ color: 'var(--primary)', fontSize: '1.5rem', marginBottom: '1rem' }}>Live Auction</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>Team captains battle it out in a real-time bidding war using their virtual purse. The highest bidder secures the player for their squad.</p>
          </Card>
          <Card className="glass" style={{ padding: '2.5rem', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', fontSize: '8rem', color: 'rgba(255,255,255,0.02)', fontWeight: 'bold', lineHeight: 1 }}>3</div>
            <h3 style={{ color: 'var(--warning)', fontSize: '1.5rem', marginBottom: '1rem' }}>The Showdown</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>Teams compete in a high-octane T20 format tournament. Only the best strategists and performers will lift the Heritage Premier League trophy.</p>
          </Card>
        </div>
      </div>

      {/* PRIZES SECTION */}
      <div className="container" style={{ marginTop: '8rem' }}>
        <div className="glass" style={{ padding: '4rem', borderRadius: '24px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(255,51,102,0.1) 0%, rgba(0,210,255,0.1) 100%)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h2 className="text-gradient" style={{ fontSize: '3rem', marginBottom: '1rem', textTransform: 'uppercase' }}>Massive Prize Pool</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', marginBottom: '3rem', maxWidth: '600px', margin: '0 auto 3rem auto' }}>Compete for cash prizes, exclusive trophies, and ultimate bragging rights on campus.</p>
          
          <div style={{ display: 'flex', justifyContent: 'center', gap: '3rem', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255, 215, 0, 0.1)', border: '2px solid gold', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem', margin: '0 auto 1rem auto', boxShadow: '0 0 30px rgba(255, 215, 0, 0.2)' }}>🏆</div>
              <h3 style={{ color: 'gold', fontSize: '1.5rem' }}>Champions</h3>
              <p style={{ color: 'var(--text-muted)' }}>₹50,000 + Trophy</p>
            </div>
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'rgba(192, 192, 192, 0.1)', border: '2px solid silver', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', margin: '0 auto 1rem auto' }}>🥈</div>
              <h3 style={{ color: 'silver', fontSize: '1.3rem' }}>Runners Up</h3>
              <p style={{ color: 'var(--text-muted)' }}>₹25,000 + Medal</p>
            </div>
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'rgba(205, 127, 50, 0.1)', border: '2px solid #cd7f32', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', margin: '0 auto 1rem auto' }}>⭐</div>
              <h3 style={{ color: '#cd7f32', fontSize: '1.3rem' }}>MVP</h3>
              <p style={{ color: 'var(--text-muted)' }}>₹5,000</p>
            </div>
          </div>
        </div>
      </div>

      {/* FAQS */}
      <div className="container" style={{ marginTop: '8rem', maxWidth: '800px' }}>
        <h2 className="text-gradient" style={{ textAlign: 'center', fontSize: '3rem', marginBottom: '4rem', textTransform: 'uppercase' }}>F.A.Q</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {[
            { q: "How do I register as a player?", a: "Click on 'Join the Draft', fill out your profile details, upload your payment screenshot for the registration fee, and wait for admin verification." },
            { q: "What happens if I go unsold in the auction?", a: "Unsold players remain in the pool and may be brought back for an accelerated mini-auction if teams still have remaining purse and squad slots." },
            { q: "Can anyone watch the live auction?", a: "Yes! The live auction dashboard is open to the public. You can watch the bidding wars in real-time as they happen." },
            { q: "How are base prices decided?", a: "Admins review player profiles, experience, and past performance to assign players into specific pools with predefined base prices before the auction begins." }
          ].map((faq, i) => (
            <Card key={i} className="glass" style={{ padding: '2rem', borderLeft: '4px solid var(--primary)' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: '#fff' }}>{faq.q}</h3>
              <p style={{ color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>{faq.a}</p>
            </Card>
          ))}
        </div>
      </div>
    </main>
  );
}
