import React from 'react';
import { motion } from 'framer-motion';
import { Box, Typography, Button } from '@mui/material';
import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <Box className="page-container" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <motion.div initial={{ opacity: 0, y: -50 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <Typography variant="h3" gutterBottom>
          مرحبًا بكم في أداة إنشاء الفيديوهات
        </Typography>
        <Typography variant="h6" gutterBottom>
          قم بدمج مقاطع الفيديو، إدارة القنوات، وضبط الإعدادات بكل سهولة
        </Typography>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 0.7 }}>
          <Button variant="contained" size="large" component={Link} to="/register">
            ابدأ الآن
          </Button>
        </motion.div>
      </motion.div>
    </Box>
  );
}