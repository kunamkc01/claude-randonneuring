// backend/src/models/index.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

// User Model (same as before)
const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  email: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
    validate: { isEmail: true }
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  firstName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  lastName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  phone: DataTypes.STRING,
  isGlobalAdmin: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

User.beforeCreate(async (user) => {
  if (user.password) {
    user.password = await bcrypt.hash(user.password, 10);
  }
});

User.beforeUpdate(async (user) => {
  if (user.changed('password')) {
    user.password = await bcrypt.hash(user.password, 10);
  }
});

User.prototype.comparePassword = async function(password) {
  return bcrypt.compare(password, this.password);
};

// Club Model (same as before)
const Club = sequelize.define('Club', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: DataTypes.TEXT,
  slogan: DataTypes.STRING,
  logo: DataTypes.STRING,
  location: DataTypes.STRING,
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

// Event Model (same as before)
const Event = sequelize.define('Event', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  clubId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Clubs', key: 'id' }
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: DataTypes.TEXT,
  distance: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  distanceUnit: {
    type: DataTypes.ENUM('km', 'miles'),
    defaultValue: 'km'
  },
  startTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  timeLimit: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Time limit in minutes'
  },
  picture: DataTypes.STRING,
  gpxFile: DataTypes.STRING,
  rideWithGpsUrl: DataTypes.STRING,
  requireGpsTag: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  requireSelfie: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

// ControlPoint Model (same as before)
const ControlPoint = sequelize.define('ControlPoint', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  eventId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Events', key: 'id' }
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  type: {
    type: DataTypes.ENUM('start', 'control', 'finish'),
    allowNull: false
  },
  sequence: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 8),
    allowNull: false
  },
  longitude: {
    type: DataTypes.DECIMAL(11, 8),
    allowNull: false
  },
  qrCode: DataTypes.TEXT,
  distanceFromStart: {
    type: DataTypes.FLOAT,
    defaultValue: 0
  }
});

// Rider Model - UPDATED with auto user creation
const Rider = sequelize.define('Rider', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    references: { model: 'Users', key: 'id' }
  },
  riderNumber: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  },
  firstName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  lastName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: { isEmail: true }
  },
  pin: {
    type: DataTypes.STRING,
    allowNull: false
  },
  emergencyContact: DataTypes.STRING,
  emergencyPhone: DataTypes.STRING,
  bibNumber: DataTypes.STRING,
  address: DataTypes.TEXT,
  dateOfBirth: DataTypes.DATE,
  medicalInfo: DataTypes.TEXT
});

// Hook to automatically create a User account when a Rider is created
Rider.beforeCreate(async (rider, options) => {
  // Check if userId is not already set and email is provided
  if (!rider.userId && rider.email) {
    try {
      // Check if a user with this email already exists
      let user = await User.findOne({ 
        where: { email: rider.email },
        transaction: options.transaction 
      });

      // If user doesn't exist, create one
      if (!user) {
        user = await User.create({
          email: rider.email,
          password: rider.pin, // Use the PIN as the initial password
          firstName: rider.firstName,
          lastName: rider.lastName,
          phone: rider.phone,
          isGlobalAdmin: false,
          isActive: true
        }, { transaction: options.transaction });
      }

      // Associate the rider with the user
      rider.userId = user.id;
    } catch (error) {
      console.error('Error creating user for rider:', error);
      throw error;
    }
  }
});

// Hook to update associated User when Rider is updated
Rider.afterUpdate(async (rider, options) => {
  if (rider.userId) {
    try {
      // Update user information if basic details changed
      const updateData = {};
      
      if (rider.changed('firstName')) updateData.firstName = rider.firstName;
      if (rider.changed('lastName')) updateData.lastName = rider.lastName;
      if (rider.changed('email')) updateData.email = rider.email;
      if (rider.changed('phone')) updateData.phone = rider.phone;

      if (Object.keys(updateData).length > 0) {
        await User.update(updateData, {
          where: { id: rider.userId },
          transaction: options.transaction
        });
      }
    } catch (error) {
      console.error('Error updating user for rider:', error);
    }
  }
});

// Checkin Model (same as before)
const Checkin = sequelize.define('Checkin', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  riderId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Riders', key: 'id' }
  },
  eventId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Events', key: 'id' }
  },
  controlPointId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'ControlPoints', key: 'id' }
  },
  checkinTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  latitude: DataTypes.DECIMAL(10, 8),
  longitude: DataTypes.DECIMAL(11, 8),
  selfieUrl: DataTypes.STRING,
  volunteerId: {
    type: DataTypes.UUID,
    references: { model: 'Users', key: 'id' }
  },
  isOffline: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  syncedAt: DataTypes.DATE,
  modifiedBy: {
    type: DataTypes.UUID,
    references: { model: 'Users', key: 'id' }
  }
});

// Junction Tables (same as before)
const ClubAdmin = sequelize.define('ClubAdmin', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  clubId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Clubs', key: 'id' }
  }
});

const ClubVolunteer = sequelize.define('ClubVolunteer', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  clubId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Clubs', key: 'id' }
  }
});

const EventRider = sequelize.define('EventRider', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  eventId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Events', key: 'id' }
  },
  riderId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Riders', key: 'id' }
  },
  status: {
    type: DataTypes.ENUM('registered', 'started', 'dnf', 'finished'),
    defaultValue: 'registered'
  },
  bibNumber: DataTypes.STRING,
  checkInTime: DataTypes.DATE
});

const ControlVolunteer = sequelize.define('ControlVolunteer', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  controlPointId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'ControlPoints', key: 'id' }
  },
  volunteerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  }
});

// Define relationships
Club.belongsToMany(User, { through: ClubAdmin, as: 'admins', foreignKey: 'clubId' });
User.belongsToMany(Club, { through: ClubAdmin, as: 'adminClubs', foreignKey: 'userId' });

Club.belongsToMany(User, { through: ClubVolunteer, as: 'volunteers', foreignKey: 'clubId' });
User.belongsToMany(Club, { through: ClubVolunteer, as: 'volunteerClubs', foreignKey: 'userId' });

Event.belongsTo(Club, { foreignKey: 'clubId' });
Club.hasMany(Event, { foreignKey: 'clubId' });

ControlPoint.belongsTo(Event, { foreignKey: 'eventId' });
Event.hasMany(ControlPoint, { foreignKey: 'eventId', as: 'controlPoints' });

Event.belongsToMany(Rider, { through: EventRider, as: 'riders', foreignKey: 'eventId' });
Rider.belongsToMany(Event, { through: EventRider, as: 'events', foreignKey: 'riderId' });

EventRider.belongsTo(Event, { foreignKey: 'eventId' });
EventRider.belongsTo(Rider, { foreignKey: 'riderId' });

ControlPoint.belongsToMany(User, { through: ControlVolunteer, as: 'volunteers', foreignKey: 'controlPointId' });
User.belongsToMany(ControlPoint, { through: ControlVolunteer, as: 'assignedControls', foreignKey: 'volunteerId' });

Checkin.belongsTo(Rider, { foreignKey: 'riderId' });
Checkin.belongsTo(Event, { foreignKey: 'eventId' });
Checkin.belongsTo(ControlPoint, { foreignKey: 'controlPointId' });
Checkin.belongsTo(User, { foreignKey: 'volunteerId', as: 'volunteer' });

Rider.belongsTo(User, { foreignKey: 'userId' });
User.hasOne(Rider, { foreignKey: 'userId' });

module.exports = {
  User,
  Club,
  Event,
  ControlPoint,
  Rider,
  Checkin,
  ClubAdmin,
  ClubVolunteer,
  EventRider,
  ControlVolunteer
};