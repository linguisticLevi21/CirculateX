/**
 * scripts/seed.js
 *
 * Seeds initial sample users & listings into MongoDB if none exist.
 * Usage: node scripts/seed.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');

const SAMPLE_LISTINGS = [
  {
    title: 'Sony A7 IV Full Frame Camera',
    category: 'Cameras',
    condition: 'Like New',
    description: 'Professional mirrorless camera in mint condition. Includes 28-70mm kit lens, 2 batteries, charger, and a padded carry case. Ideal for weekend shoots or events.',
    pricePerDay: 800,
    deposit: 15000,
    minDays: 1,
    maxDays: 14,
    location: 'Koramangala, Bangalore',
    rating: 4.9,
    ratingCount: 12,
    totalLends: 18,
    available: true,
  },
  {
    title: 'PlayStation 5 Disc Edition + 2 Controllers',
    category: 'Gaming',
    condition: 'Excellent',
    description: 'PS5 Console with 2 DualSense wireless controllers and 3 top games included. Clean, sanitized, and ready for weekend gaming.',
    pricePerDay: 350,
    deposit: 12000,
    minDays: 1,
    maxDays: 15,
    location: 'Indiranagar, Bangalore',
    rating: 4.8,
    ratingCount: 9,
    totalLends: 14,
    available: true,
  },
  {
    title: 'Bosch Professional 18V Cordless Drill Kit',
    category: 'Tools',
    condition: 'Good',
    description: 'Cordless hammer drill with 40-piece bit set, 2 lithium batteries, fast charger, and carrying case. Great for DIY repairs and furniture assembly.',
    pricePerDay: 120,
    deposit: 2500,
    minDays: 1,
    maxDays: 30,
    location: 'HSR Layout, Bangalore',
    rating: 4.7,
    ratingCount: 15,
    totalLends: 27,
    available: true,
  },
  {
    title: 'Fender Stratocaster Electric Guitar + Amp',
    category: 'Music',
    condition: 'Excellent',
    description: 'Classic sunburst electric guitar with practice amp, cable, strap, picks, and padded gig bag. Fresh strings installed.',
    pricePerDay: 450,
    deposit: 10000,
    minDays: 2,
    maxDays: 21,
    location: 'Bandra West, Mumbai',
    rating: 4.9,
    ratingCount: 7,
    totalLends: 11,
    available: true,
  },
  {
    title: 'MacBook Pro 16" M3 Pro (18GB / 512GB)',
    category: 'Electronics',
    condition: 'Like New',
    description: 'High-performance workstation for video editing, coding, or design sprints. Includes original MagSafe charger and protective sleeve.',
    pricePerDay: 1400,
    deposit: 25000,
    minDays: 1,
    maxDays: 14,
    location: 'Powai, Mumbai',
    rating: 4.9,
    ratingCount: 5,
    totalLends: 6,
    available: true,
  },
  {
    title: 'Quechua 4-Person Waterproof Camping Tent',
    category: 'Outdoor',
    condition: 'Good',
    description: 'Easy-pitch 4-person camping tent with rainfly, aluminum pegs, and carry bag. Great for weekend treks and road trips.',
    pricePerDay: 250,
    deposit: 3000,
    minDays: 2,
    maxDays: 14,
    location: 'Kothrud, Pune',
    rating: 4.8,
    ratingCount: 8,
    totalLends: 12,
    available: true,
  },
];

async function seed() {
  await connectDB();

  const existingCount = await Listing.countDocuments();
  if (existingCount > 0) {
    console.log(`Database already has ${existingCount} listing(s). Skipping seed.`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash('Demo@1234', 12);
  let demoLender = await User.findOne({ email: 'arjun.lender@circulatex.in' });
  if (!demoLender) {
    demoLender = await User.create({
      name: 'Arjun Mehta',
      email: 'arjun.lender@circulatex.in',
      passwordHash,
      location: 'Koramangala, Bangalore',
      isVerified: true,
    });
  }

  const docs = SAMPLE_LISTINGS.map((item) => ({
    ...item,
    lenderId: demoLender._id,
  }));

  await Listing.insertMany(docs);
  console.log(`Seeded ${docs.length} sample listings under ${demoLender.email} (password: Demo@1234)`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
