const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { port, clientOrigins, nodeEnv } = require('./config/env');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', 1); // behind a load balancer on AWS

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, cb) => (!origin || clientOrigins.includes(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS'))),
  })
);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/staff', require('./routes/staffRoutes'));
app.use('/api/tasks', require('./routes/taskRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/points', require('./routes/pointRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  connectDB()
    .then(() => app.listen(port, () => console.log(`API listening on :${port} (${nodeEnv})`)))
    .catch((err) => {
      console.error('Failed to start server:', err.message);
      process.exit(1);
    });
}

module.exports = app;

//username : drmudhiwallar_db_user
//Password : YYvwHIcgf9mB4Mn0 

//mongodb+srv://drmudhiwallar_db_user:YYvwHIcgf9mB4Mn0@cluster0.s0zcmxy.mongodb.net/