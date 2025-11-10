import React, { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button, Alert } from '@mui/material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { token } = useAuth();
  const [preferences, setPreferences] = useState({ theme: '', language: '' });
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await axios.get('/api/settings', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.data && response.data.preferences) {
          setPreferences(response.data.preferences);
        }
      } catch (err) {
        console.error(err);
      }
    };
    if (token) fetchSettings();
  }, [token]);

  const handleChange = (e) => {
    setPreferences({ ...preferences, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    try {
      await axios.post('/api/settings', { preferences }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage('تم حفظ الإعدادات بنجاح');
    } catch (err) {
      setError('فشل حفظ الإعدادات');
    }
  };

  return (
    <Box className="page-container" sx={{ maxWidth: 400, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        الإعدادات
      </Typography>
      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <form onSubmit={handleSave}>
        <TextField
          label="السمة (Theme)"
          name="theme"
          value={preferences.theme || ''}
          onChange={handleChange}
          fullWidth
          margin="normal"
        />
        <TextField
          label="اللغة (Language)"
          name="language"
          value={preferences.language || ''}
          onChange={handleChange}
          fullWidth
          margin="normal"
        />
        <Button type="submit" variant="contained" color="primary" fullWidth sx={{ mt: 2 }}>
          حفظ
        </Button>
      </form>
    </Box>
  );
}