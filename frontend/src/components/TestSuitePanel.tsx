import React, { useState, useEffect } from 'react';
import { TestSuite } from '../types';
import TestCard from './TestCard';

interface TestSuitePanelProps {
  testSuite: TestSuite;
}

const TestSuitePanel: React.FC<TestSuitePanelProps> = ({ testSuite }: TestSuitePanelProps) => {
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null);
  const [screenshots, setScreenshots] = useState<any[]>([]);
  const [loadingScreenshots, setLoadingScreenshots] = useState(false);

  // Fetch screenshots when test suite completes
  useEffect(() => {
    const fetchScreenshots = async () => {
      if (testSuite.status === 'completed' || testSuite.status === 'failed') {
        setLoadingScreenshots(true);
        try {
          const response = await fetch(`http://localhost:8080/api/test-runs/${testSuite.id}/screenshots`);
          if (response.ok) {
            const data = await response.json();
            setScreenshots(data.screenshots || []);
          }
        } catch (error) {
          console.error('Failed to fetch screenshots:', error);
        } finally {
          setLoadingScreenshots(false);
        }
      }
    };

    fetchScreenshots();
  }, [testSuite.status, testSuite.id]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return testSuite.failed_tests > 0 ? 'border-l-red-500' : 'border-l-green-500';
      case 'running':
        return 'border-l-blue-500';
      case 'failed':
        return 'border-l-red-500';
      default:
        return 'border-l-gray-500';
    }
  };

  const getProgressPercentage = () => {
    if (testSuite.total_tests === 0) return 0;
    const completedTests = testSuite.passed_tests + testSuite.failed_tests + testSuite.skipped_tests;
    return (completedTests / testSuite.total_tests) * 100;
  };

  const formatDuration = () => {
    if (!testSuite.start_time) return '';
    const start = new Date(testSuite.start_time);
    const end = testSuite.end_time ? new Date(testSuite.end_time) : new Date();
    const duration = (end.getTime() - start.getTime()) / 1000;
    return `${duration.toFixed(1)}s`;
  };

  const handleViewScreenshot = (screenshotPath: string) => {
    setSelectedScreenshot(screenshotPath);
  };

  const closeScreenshotModal = () => {
    setSelectedScreenshot(null);
  };

  return (
    <div className={`bg-white rounded-lg shadow-lg border-l-4 ${getStatusColor(testSuite.status)} mb-6`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-800">{testSuite.name}</h2>
          <div className="flex items-center gap-4">
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
              testSuite.status === 'completed' 
                ? testSuite.failed_tests > 0 
                  ? 'bg-red-100 text-red-800' 
                  : 'bg-green-100 text-green-800'
                : testSuite.status === 'running'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-gray-100 text-gray-800'
            }`}>
              {testSuite.status.toUpperCase()}
            </span>
            {formatDuration() && (
              <span className="text-sm text-gray-600 font-mono">
                Duration: {formatDuration()}
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Progress</span>
            <span>{Math.round(getProgressPercentage())}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${getProgressPercentage()}%` }}
            ></div>
          </div>
          
          {/* Current Test Status */}
          {testSuite.status === 'running' && (
            <div className="mt-2 p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                <span className="text-sm font-medium text-blue-700">
                  {(() => {
                    const runningTest = testSuite.tests.find(test => test.status === 'running');
                    const pendingTest = testSuite.tests.find(test => test.status === 'pending');
                    if (runningTest) {
                      return `Running: ${runningTest.name}`;
                    } else if (pendingTest) {
                      return `Next: ${pendingTest.name}`;
                    } else {
                      return 'Preparing tests...';
                    }
                  })()}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-4 gap-4 text-center">
          <div className="bg-gray-50 rounded p-3">
            <div className="text-2xl font-bold text-gray-800">{testSuite.total_tests}</div>
            <div className="text-sm text-gray-600">Total</div>
          </div>
          <div className="bg-green-50 rounded p-3">
            <div className="text-2xl font-bold text-green-600">{testSuite.passed_tests}</div>
            <div className="text-sm text-gray-600">Passed</div>
          </div>
          <div className="bg-red-50 rounded p-3">
            <div className="text-2xl font-bold text-red-600">{testSuite.failed_tests}</div>
            <div className="text-sm text-gray-600">Failed</div>
          </div>
          <div className="bg-yellow-50 rounded p-3">
            <div className="text-2xl font-bold text-yellow-600">{testSuite.skipped_tests}</div>
            <div className="text-sm text-gray-600">Skipped</div>
          </div>
        </div>
      </div>

      {/* Test Results */}
      <div className="p-6">
        <h3 className="text-lg font-semibold mb-4">Test Results</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {testSuite.tests.map((test) => (
            <TestCard 
              key={test.id} 
              test={test} 
              onViewScreenshot={handleViewScreenshot}
            />
          ))}
        </div>
      </div>

      {/* Screenshots Gallery */}
      {(testSuite.status === 'completed' || testSuite.status === 'failed') && (
        <div className="p-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold mb-4">📸 Test Screenshots ({screenshots.length})</h3>
          
          {loadingScreenshots ? (
            <div className="flex items-center gap-2 text-gray-600">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
              Loading screenshots...
            </div>
          ) : screenshots.length > 0 ? (
            <div className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
              {screenshots.map((screenshot, index) => (
                <div 
                  key={screenshot.filename}
                  className="relative group cursor-pointer"
                  onClick={() => handleViewScreenshot(screenshot.filename)}
                >
                  <img
                    src={`http://localhost:8080${screenshot.path}`}
                    alt={`Screenshot ${index + 1}`}
                    className="w-full h-20 object-cover rounded border hover:ring-2 hover:ring-blue-500 transition-all"
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all rounded flex items-center justify-center">
                    <span className="text-white opacity-0 group-hover:opacity-100 text-xs font-medium">
                      View
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1 truncate">
                    {screenshot.filename.replace(/^step_\d+_/, '').replace(/\d+\.png$/, '')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500 text-center py-4">
              No screenshots captured for this test run
            </div>
          )}
        </div>
      )}

      {/* Screenshot Modal */}
      {selectedScreenshot && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={closeScreenshotModal}>
          <div className="bg-white rounded-lg p-4 max-w-4xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Screenshot</h3>
              <button 
                onClick={closeScreenshotModal}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ×
              </button>
            </div>
            <img 
              src={`http://localhost:8080/api/screenshots/${selectedScreenshot}`}
              alt="Test Screenshot"
              className="max-w-full h-auto rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default TestSuitePanel;