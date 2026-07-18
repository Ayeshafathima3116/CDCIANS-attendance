import fs from 'fs';
import path from 'path';

const configFilePath = path.join(process.cwd(), 'college_config.json');

const defaultConfig = {
  latitude: parseFloat(process.env.COLLEGE_LATITUDE || '17.38504'),
  longitude: parseFloat(process.env.COLLEGE_LONGITUDE || '78.48667'),
  radius: parseInt(process.env.COLLEGE_GEO_RADIUS_METERS || '50', 10),
};

export function getCollegeConfig() {
  try {
    if (fs.existsSync(configFilePath)) {
      const fileData = fs.readFileSync(configFilePath, 'utf8');
      return JSON.parse(fileData);
    }
  } catch (error) {
    console.error('Error reading config file:', error);
  }
  return defaultConfig;
}

export function saveCollegeConfig(config) {
  try {
    const updatedConfig = {
      latitude: parseFloat(config.latitude),
      longitude: parseFloat(config.longitude),
      radius: parseInt(config.radius, 10),
    };
    fs.writeFileSync(configFilePath, JSON.stringify(updatedConfig, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing config file:', error);
    return false;
  }
}
