require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoose = require('mongoose');
const uploadRouter = require('./routes/upload');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/reliable_uploader';
mongoose.connect(mongoUri).then(()=>console.log('MongoDB connected')).catch(e=>{console.error(e);process.exit(1);});

app.get('/health', (req,res)=>res.json({ ok:true, time:new Date().toISOString() }));
app.use('/upload', uploadRouter);

app.listen(process.env.PORT || 3000, ()=>console.log('API listening'));