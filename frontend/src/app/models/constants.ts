// frontend/src/app/models/constants.ts
export const APP_CONSTANTS = {
  TOKEN_KEY: 'token',
  USER_KEY: 'currentUser',
  IS_RIDER_KEY: 'isRider',
  OFFLINE_CHECKINS_KEY: 'offlineCheckins',
  
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'],
  ALLOWED_GPX_TYPES: ['application/gpx+xml', 'application/xml', 'text/xml'],
  
  DEFAULT_PAGE_SIZE: 20,
  DEFAULT_AVATAR_URL: '/assets/images/default-avatar.png',
  DEFAULT_CLUB_LOGO: '/assets/images/default-club-logo.png',
  DEFAULT_EVENT_IMAGE: '/assets/images/default-event.jpg',
  
  SNACKBAR_DURATION: 3000,
  
  API_TIMEOUT: 30000, // 30 seconds
  
  MIN_PASSWORD_LENGTH: 8,
  PIN_LENGTH: 6,
  
  DEFAULT_MAP_CENTER: { lat: 40.7128, lng: -74.0060 }, // New York
  DEFAULT_MAP_ZOOM: 13
};