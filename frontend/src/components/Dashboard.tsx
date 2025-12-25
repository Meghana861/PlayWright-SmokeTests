import React, { useState, useEffect } from 'react';
import { TestSuite } from '../types';
import { useWebSocket } from '../hooks/useWebSocket';
import TestSuitePanel from './TestSuitePanel';
import TestConfigForm from './TestConfigForm';

interface BICTestConfig {
  website_url: string;
  credentials?: {
    username?: string;
    password?: string;
    api_key?: string;
    additional_headers?: Record<string, string>;
  };
  test_types: string[];
  timeout: number;
  browser: string;
  headless: boolean;
}

const Dashboard: React.FC = () => {
  const [isStartingTest, setIsStartingTest] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [showConfigForm, setShowConfigForm] = useState(true);
  
  const { 
    isConnected, 
    testSuites, 
    lastMessage,
    sendMessage 
  } = useWebSocket('ws://localhost:8080/ws'); // Updated port to match backend

  // Handle new log messages
  useEffect(() => {
    if (lastMessage) {
      const logMessage = `[${new Date().toLocaleTimeString()}] ${lastMessage.type}: ${JSON.stringify(lastMessage.data)}`;
      setLogs((prev: string[]) => [...prev.slice(-50), logMessage]); // Keep last 50 logs
    }
  }, [lastMessage]);

  const startTestRun = async (config: BICTestConfig, runName?: string) => {
    setIsStartingTest(true);
    try {
      const response = await fetch('http://localhost:8080/api/test-runs/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          config,
          run_name: runName
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to start test run');
      }
      
      const result = await response.json();
      console.log('Test run started:', result);
      setShowConfigForm(false); // Hide form after starting test
    } catch (error) {
      console.error('Error starting test run:', error);
      alert('Failed to start test run. Please check the backend connection.');
    } finally {
      setIsStartingTest(false);
    }
  };

  const pingWebSocket = () => {
    sendMessage('ping');
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const showNewTestForm = () => {
    setShowConfigForm(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                🧪 Test Dashboard
              </h1>
              <p className="text-gray-600 mt-1">
                Build Integrity Smoke Test Suite - Real-time Monitoring
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Connection Status */}
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-sm text-gray-600">
                  {isConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>
              
              {/* Controls */}
              <button
                onClick={pingWebSocket}
                disabled={!isConnected}
                className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400 rounded transition-colors"
              >
                Ping
              </button>
              
              {!showConfigForm && (
                <button
                  onClick={showNewTestForm}
                  className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-colors"
                >
                  ➕ New Test
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Test Configuration Form */}
        {showConfigForm && (
          <div className="mb-8">
            <TestConfigForm 
              onSubmit={startTestRun}
              isSubmitting={isStartingTest}
            />
          </div>
        )}

        {/* Test Suites */}
        <div className="mb-8">
          {testSuites.length === 0 && !showConfigForm ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🚀</div>
              <h2 className="text-2xl font-bold text-gray-700 mb-2">
                Ready to Test
              </h2>
              <p className="text-gray-600 mb-6">
                Configure and start a website BIC check to monitor build integrity.
              </p>
              <p className="text-sm text-gray-500">
                This dashboard provides real-time updates via WebSocket and shows test progress, screenshots, and results.
              </p>
              <button
                onClick={showNewTestForm}
                className="mt-4 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
              >
                Start New BIC Test
              </button>
            </div>
          ) : testSuites.length > 0 ? (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-4">
                Test Runs ({testSuites.length})
              </h2>
              {testSuites.map((testSuite) => (
                <TestSuitePanel key={testSuite.id} testSuite={testSuite} />
              ))}
            </div>
          ) : null}
        </div>

        {/* Real-time Logs */}
        <div className="bg-white rounded-lg shadow-lg">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-800">
              📜 Real-time Logs
            </h3>
            <button
              onClick={clearLogs}
              className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
            >
              Clear
            </button>
          </div>
          <div className="p-4">
            <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm h-64 overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-gray-500 text-center pt-20">
                  Waiting for test events...
                </div>
              ) : (
                logs.map((log, index) => (
                  <div key={index} className="mb-1">
                    {log}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center text-sm text-gray-600">
            <div>
              <p>Test Dashboard POC - FastAPI + React + Playwright</p>
            </div>
            <div className="flex gap-4">
              <span>Backend: localhost:8000</span>
              <span>Frontend: localhost:3000</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;