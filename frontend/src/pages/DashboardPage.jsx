import React from 'react';
import { Box, Typography } from '@mui/material';

export default function DashboardPage() {
  return (
    <Box className="page-container" sx={{ textAlign: 'center' }}>
      <Typography variant="h4" gutterBottom>
        لوحة التحكم
      </Typography>
      <Typography variant="body1">
        مرحبًا بك! استخدم الروابط في الشريط العلوي لإدارة قنواتك وتغيير الإعدادات.
      </Typography>
    </Box>
  );
}