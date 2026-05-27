"use client";

import React, { useState } from 'react';
import { Card, Input, Button } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { CldUploadWidget } from 'next-cloudinary';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'PLAYER',
    phone: '',
    year_of_study: '',
    department: '',
    pref_position_1: '',
    pref_position_2: '',
    pref_position_3: '',
    about: '',
    payment_screenshot: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('http://localhost:8000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      
      if (res.ok) {
        // Automatically login after successful registration
        const loginRes = await fetch('http://localhost:8000/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: formData.email, password: formData.password })
        });
        const loginData = await loginRes.json();
        if (loginRes.ok) {
          login(loginData.access_token);
        } else {
          window.location.href = '/auth/login';
        }
      } else {
        let errorMsg = 'Registration failed';
        if (typeof data.detail === 'string') {
          errorMsg = data.detail;
        } else if (Array.isArray(data.detail)) {
          errorMsg = data.detail.map((err: any) => `${err.loc?.[1] || err.loc?.[0]}: ${err.msg}`).join(', ');
        }
        setError(errorMsg);
      }
    } catch (err) {
      setError('Network error. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container flex-center animate-fade-in" style={{ minHeight: '100vh', padding: '2rem 0' }}>
      <Card className="animate-slide-up" style={{ width: '100%', maxWidth: '600px' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontSize: '2rem' }} className="text-gradient">
          Join HPL 2026
        </h2>
        {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', textAlign: 'center', background: 'rgba(255,51,102,0.1)', padding: '0.5rem', borderRadius: '8px' }}>{error}</div>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Input label="Full Name" type="text" name="full_name" placeholder="John Doe" value={formData.full_name} onChange={handleChange} required />
            <Input label="Email Address" type="email" name="email" placeholder="john@example.com" value={formData.email} onChange={handleChange} required />
            <Input label="Mobile Number" type="tel" name="phone" placeholder="+91 9876543210" value={formData.phone} onChange={handleChange} required />
            <Input label="Password" type="password" name="password" placeholder="••••••••" value={formData.password} onChange={handleChange} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Input label="Year of Study" type="text" name="year_of_study" placeholder="e.g. 3rd Year" value={formData.year_of_study} onChange={handleChange} />
            <Input label="Department" type="text" name="department" placeholder="e.g. CSE" value={formData.department} onChange={handleChange} />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Role</label>
            <select name="role" value={formData.role} onChange={handleChange} className="input-field" style={{ padding: '0.75rem' }}>
              <option value="PLAYER">Player</option>
              <option value="CAPTAIN">Captain</option>
              <option value="AUCTIONEER">Auctioneer</option>
            </select>
          </div>

          {formData.role === 'PLAYER' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <Input label="Pref Position 1" type="text" name="pref_position_1" placeholder="ST" value={formData.pref_position_1} onChange={handleChange} />
                <Input label="Pref Position 2" type="text" name="pref_position_2" placeholder="LW" value={formData.pref_position_2} onChange={handleChange} />
                <Input label="Pref Position 3" type="text" name="pref_position_3" placeholder="CAM" value={formData.pref_position_3} onChange={handleChange} />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>About Yourself</label>
                <textarea 
                  name="about" 
                  value={formData.about} 
                  onChange={handleChange} 
                  className="input-field" 
                  style={{ minHeight: '80px', width: '100%', resize: 'vertical', padding: '0.75rem' }} 
                  placeholder="Tell us about your playing style..." 
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Payment Screenshot (Required)</label>
                <CldUploadWidget
                  uploadPreset="hpl_frontend_upload"
                  onSuccess={(result: any) => {
                    setFormData({ ...formData, payment_screenshot: result.info.secure_url });
                  }}
                  options={{
                    maxImageFileSize: 5000000,
                    clientAllowedFormats: ['images'],
                    sources: ['local', 'camera']
                  }}
                >
                  {({ open }) => {
                    return (
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => open()} 
                        style={{ width: '100%', textAlign: 'center', borderColor: formData.payment_screenshot ? 'var(--primary)' : '' }}
                      >
                        {formData.payment_screenshot ? 'Screenshot Uploaded ✓' : 'Upload Payment Screenshot'}
                      </Button>
                    );
                  }}
                </CldUploadWidget>
              </div>
            </>
          )}

          <Button type="submit" className="w-full" style={{ width: '100%', marginTop: '1rem' }} isLoading={loading}>
            Register
          </Button>
        </form>
        <div style={{ marginTop: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Already have an account? <Link href="/auth/login" style={{ color: 'var(--primary)' }}>Login</Link>
        </div>
      </Card>
    </div>
  );
}
