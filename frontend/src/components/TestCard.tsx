import React from 'react';
import { TestRun } from '../types';

interface TestCardProps {
  test: TestRun;
  onViewScreenshot?: (screenshotPath: string) => void;
}

const TestCard: React.FC<TestCardProps> = ({ test, onViewScreenshot }: TestCardProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'passed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'running':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'pending':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'skipped':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'passed':
        return '✅';
      case 'failed':
        return '❌';
      case 'running':
        return '🔄';
      case 'pending':
        return '⏳';
      case 'skipped':
        return '⏭️';
      default:
        return '❓';
    }
  };

  const formatTestName = (name: string) => {
    return name
      .replace(/^test_/, '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDuration = (duration?: number) => {
    if (!duration) return '';
    return `${duration.toFixed(2)}s`;
  };

  return (
    <div className={`border rounded-lg p-4 transition-all duration-200 hover:shadow-md ${getStatusColor(test.status)}`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-lg flex items-center gap-2">
          <span className="text-xl">{getStatusIcon(test.status)}</span>
          {formatTestName(test.name)}
        </h3>
        {test.duration && (
          <span className="text-sm font-mono bg-white bg-opacity-60 px-2 py-1 rounded">
            {formatDuration(test.duration)}
          </span>
        )}
      </div>

      <div className="text-sm space-y-1">
        <div className="flex justify-between">
          <span className="font-medium">Status:</span>
          <span className="capitalize">{test.status}</span>
        </div>
        
        {test.start_time && (
          <div className="flex justify-between">
            <span className="font-medium">Started:</span>
            <span>{new Date(test.start_time).toLocaleTimeString()}</span>
          </div>
        )}
        
        {test.end_time && (
          <div className="flex justify-between">
            <span className="font-medium">Completed:</span>
            <span>{new Date(test.end_time).toLocaleTimeString()}</span>
          </div>
        )}
      </div>

      {test.error_message && (
        <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          <strong>Error:</strong> {test.error_message}
        </div>
      )}

      {test.screenshot_path && (
        <div className="mt-3">
          <button
            onClick={() => onViewScreenshot?.(test.screenshot_path!)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
          >
            📸 View Screenshot
          </button>
        </div>
      )}
    </div>
  );
};

export default TestCard;