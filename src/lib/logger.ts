
type LogLevel = 'info' | 'warn' | 'error';

interface LogData {
  level: LogLevel;
  message: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

const isProduction = process.env.NODE_ENV === 'production';

function log(level: LogLevel, message: string, data?: Record<string, unknown>) {
  if (!isProduction) {
    const logData: LogData = {
      level,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
    
    const colorMap: Record<LogLevel, string> = {
      info: '\x1b[34m', // Blue
      warn: '\x1b[33m', // Yellow
      error: '\x1b[31m', // Red
    };
    
    console.log(
      `${colorMap[level]}[${logData.timestamp}] [${level.toUpperCase()}] ${logData.message}\x1b[0m`,
      data ? JSON.stringify(data, null, 2) : ''
    );
  }
}

export const logger = {
  info: (message: string, data?: Record<string, unknown>) => log('info', message, data),
  warn: (message: string, data?: Record<string, unknown>) => log('warn', message, data),
  error: (message: string, data?: Record<string, unknown>) => log('error', message, data),
};
