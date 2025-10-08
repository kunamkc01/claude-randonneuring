//backend/src/scripts/seed.js - Database seeding script
const dotenv = require('dotenv');
dotenv.config();

const { sequelize } = require('../config/database');
const { User, Club, Event, ControlPoint, Rider } = require('../models');
const bcrypt = require('bcryptjs');


async function seed() {
  try {
    console.log('🌱 Starting database seed...');

    // Sync database
    await sequelize.sync({ force: true });
    console.log('✅ Database synced');

    // Create Global Admin
    const admin = await User.create({
      email: 'admin@randonneuring.com',
      password: 'Admin@123',
      firstName: 'Super',
      lastName: 'Admin',
      phone: '+1234567890',
      isGlobalAdmin: true
    });
    console.log('✅ Global Admin created:', admin.email);

    // Create Sample Club
    const club = await Club.create({
      name: 'Metropolitan Randonneurs',
      description: 'Premier randonneuring club in the city',
      slogan: 'Ride Far, Ride Together',
      location: 'New York, NY'
    });
    console.log('✅ Sample Club created:', club.name);

    // Create Club Admin
    const clubAdmin = await User.create({
      email: 'clubadmin@randonneuring.com',
      password: 'ClubAdmin@123',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+1234567891'
    });

    // Associate club admin
    await club.addAdmin(clubAdmin);
    console.log('✅ Club Admin created and assigned');

    // Create Sample Event
    const event = await Event.create({
      clubId: club.id,
      name: '200km Brevet',
      description: 'Classic 200km randonneuring event',
      distance: 200,
      distanceUnit: 'km',
      startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
      timeLimit: 810, // 13.5 hours in minutes
      requireGpsTag: true,
      requireSelfie: true
    });
    console.log('✅ Sample Event created:', event.name);

    // Create Control Points
    const controlPoints = await ControlPoint.bulkCreate([
      {
        eventId: event.id,
        name: 'Start',
        type: 'start',
        sequence: 0,
        latitude: 40.7128,
        longitude: -74.0060,
        distanceFromStart: 0
      },
      {
        eventId: event.id,
        name: 'Control 1 - Riverside',
        type: 'control',
        sequence: 1,
        latitude: 40.8128,
        longitude: -73.9560,
        distanceFromStart: 50
      },
      {
        eventId: event.id,
        name: 'Control 2 - Mountain View',
        type: 'control',
        sequence: 2,
        latitude: 40.9128,
        longitude: -73.8560,
        distanceFromStart: 100
      },
      {
        eventId: event.id,
        name: 'Control 3 - Valley Point',
        type: 'control',
        sequence: 3,
        latitude: 40.8628,
        longitude: -73.9060,
        distanceFromStart: 150
      },
      {
        eventId: event.id,
        name: 'Finish',
        type: 'finish',
        sequence: 4,
        latitude: 40.7128,
        longitude: -74.0060,
        distanceFromStart: 200
      }
    ]);
    console.log('✅ Control Points created:', controlPoints.length);

    // Generate QR codes for control points
    const QRCode = require('qrcode');
    for (const cp of controlPoints) {
      const qrData = JSON.stringify({
        controlPointId: cp.id,
        eventId: event.id,
        name: cp.name,
        type: cp.type
      });
      const qrCode = await QRCode.toDataURL(qrData);
      await cp.update({ qrCode });
    }
    console.log('✅ QR Codes generated');

    const rider1 = await Rider.create({
        riderNumber: 'R001',
        firstName: 'Alice',
        lastName: 'Johnson',
        phone: '+1234567892',
        email: 'alice@example.com',
        pin: '123456',
        emergencyContact: 'Bob Johnson',
        emergencyPhone: '+1234567893'
      });


    const rider2 = await Rider.create( {
        riderNumber: 'R002',
        firstName: 'Bob',
        lastName: 'Smith',
        phone: '+1234567894',
        email: 'bob@example.com',
        pin: '654321',
        emergencyContact: 'Carol Smith',
        emergencyPhone: '+1234567895'
      });


    const rider3 = await Rider.create({
        riderNumber: 'R003',
        firstName: 'Carol',
        lastName: 'Williams',
        phone: '+1234567896',
        email: 'carol@example.com',
        pin: '111111',
        emergencyContact: 'David Williams',
        emergencyPhone: '+1234567897'
      });

      const riders =[rider1, rider2, rider3]

      console.log(riders);
    // // Create Sample Riders
    // const riders = await Rider.bulkCreate([
    //   {
    //     riderNumber: 'R001',
    //     firstName: 'Alice',
    //     lastName: 'Johnson',
    //     phone: '+1234567892',
    //     email: 'alice@example.com',
    //     pin: '123456',
    //     emergencyContact: 'Bob Johnson',
    //     emergencyPhone: '+1234567893'
    //   },
    //   {
    //     riderNumber: 'R002',
    //     firstName: 'Bob',
    //     lastName: 'Smith',
    //     phone: '+1234567894',
    //     email: 'bob@example.com',
    //     pin: '654321',
    //     emergencyContact: 'Carol Smith',
    //     emergencyPhone: '+1234567895'
    //   },
    //   {
    //     riderNumber: 'R003',
    //     firstName: 'Carol',
    //     lastName: 'Williams',
    //     phone: '+1234567896',
    //     email: 'carol@example.com',
    //     pin: '111111',
    //     emergencyContact: 'David Williams',
    //     emergencyPhone: '+1234567897'
    //   }
    // ]);
    console.log('✅ Sample Riders created:', riders.length);

    // Register riders for event
    await event.addRiders(riders);
    console.log('✅ Riders registered for event');

    console.log('');
    console.log('🎉 Database seeding completed successfully!');
    console.log('');
    console.log('📋 Login Credentials:');
    console.log('========================');
    console.log('Global Admin:');
    console.log('  Email: admin@randonneuring.com');
    console.log('  Password: Admin@123');
    console.log('');
    console.log('Club Admin:');
    console.log('  Email: clubadmin@randonneuring.com');
    console.log('  Password: ClubAdmin@123');
    console.log('');
    console.log('Sample Riders:');
    console.log('  R001 - PIN: 123456');
    console.log('  R002 - PIN: 654321');
    console.log('  R003 - PIN: 111111');
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
}

seed();