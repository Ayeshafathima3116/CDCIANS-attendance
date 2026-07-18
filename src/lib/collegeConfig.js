import prisma from './prisma';

const defaultConfig = {
  latitude: parseFloat(process.env.COLLEGE_LATITUDE || '17.38504'),
  longitude: parseFloat(process.env.COLLEGE_LONGITUDE || '78.48667'),
  radius: parseInt(process.env.COLLEGE_GEO_RADIUS_METERS || '200', 10),
  startTime: '09:00',
  endTime: '17:00'
};

export async function getCollegeConfig() {
  try {
    const config = await prisma.systemSettings.findUnique({
      where: { id: 'default' }
    });
    
    if (config) {
      return config;
    }
    
    // If not exists in DB yet, create the default one
    const newConfig = await prisma.systemSettings.create({
      data: {
        id: 'default',
        latitude: defaultConfig.latitude,
        longitude: defaultConfig.longitude,
        radius: defaultConfig.radius,
        startTime: defaultConfig.startTime,
        endTime: defaultConfig.endTime
      }
    });
    
    return newConfig;
  } catch (error) {
    console.error('Error fetching config from DB:', error);
    return defaultConfig;
  }
}

export async function saveCollegeConfig(config) {
  try {
    const updatedConfig = await prisma.systemSettings.upsert({
      where: { id: 'default' },
      update: {
        latitude: parseFloat(config.latitude),
        longitude: parseFloat(config.longitude),
        radius: parseInt(config.radius, 10),
        startTime: config.startTime || '09:00',
        endTime: config.endTime || '17:00'
      },
      create: {
        id: 'default',
        latitude: parseFloat(config.latitude),
        longitude: parseFloat(config.longitude),
        radius: parseInt(config.radius, 10),
        startTime: config.startTime || '09:00',
        endTime: config.endTime || '17:00'
      }
    });
    return updatedConfig;
  } catch (error) {
    console.error('Error writing config to DB:', error);
    return null;
  }
}
