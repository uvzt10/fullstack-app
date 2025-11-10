import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Select,
  MenuItem,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Stack,
  Alert,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function ChannelsPage() {
  const { token } = useAuth();
  const [channels, setChannels] = useState([]);
  const [form, setForm] = useState({ name: '', type: 'youtube' });
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchChannels = async () => {
      try {
        const response = await axios.get('/api/channels', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setChannels(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    if (token) fetchChannels();
  }, [token]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.name) {
      setError('الاسم مطلوب');
      return;
    }
    try {
      const response = await axios.post('/api/channels', form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setChannels([...channels, response.data]);
      setForm({ name: '', type: 'youtube' });
    } catch (err) {
      setError(err.response?.data?.message || 'فشل إضافة القناة');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`/api/channels/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setChannels(channels.filter((c) => c.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Box className="page-container">
      <Typography variant="h4" gutterBottom>
        إدارة القنوات
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box component="form" onSubmit={handleAdd} sx={{ mb: 4 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="اسم القناة"
            name="name"
            value={form.name}
            onChange={handleChange}
            fullWidth
          />
          <Select
            name="type"
            value={form.type}
            onChange={handleChange}
            fullWidth
          >
            <MenuItem value="youtube">YouTube</MenuItem>
            <MenuItem value="pexels">Pexels</MenuItem>
          </Select>
          <Button type="submit" variant="contained" color="primary">
            إضافة
          </Button>
        </Stack>
      </Box>
      {channels.length === 0 && (
        <Typography>لا توجد قنوات مضافة بعد.</Typography>
      )}
      <Stack spacing={2}>
        {channels.map((channel) => (
          <Card key={channel.id} variant="outlined">
            <CardContent>
              <Typography variant="h6">{channel.name}</Typography>
              <Typography variant="body2">النوع: {channel.type}</Typography>
            </CardContent>
            <CardActions>
              {/* For simplicity only delete is implemented. Edit could open modal to update channel */}
              <IconButton onClick={() => handleDelete(channel.id)} color="error">
                <DeleteIcon />
              </IconButton>
            </CardActions>
          </Card>
        ))}
      </Stack>
    </Box>
  );
}