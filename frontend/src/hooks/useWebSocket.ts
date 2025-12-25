import { useState, useEffect, useRef } from 'react';
import { TestSuite, WebSocketMessage } from '../types';

export const useWebSocket = (url: string) => {
  const [isConnected, setIsConnected] = useState(false);
  const [testSuites, setTestSuites] = useState<TestSuite[]>([]);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const connect = () => {
    try {
      const ws = new WebSocket(url);
      
      ws.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          setLastMessage(message);
          
          switch (message.type) {
            case 'test_run_started':
              const newSuite = typeof message.data === 'string' 
                ? JSON.parse(message.data) 
                : message.data;
              setTestSuites((prev: TestSuite[]) => [...prev, newSuite]);
              break;
              
            case 'test_progress':
            case 'test_started':
            case 'test_completed':
              const updatedSuite = typeof message.data === 'string' 
                ? JSON.parse(message.data) 
                : message.data;
              
              if (message.type === 'test_started' || message.type === 'test_completed') {
                // Handle individual test updates
                const { run_id, test } = updatedSuite;
                setTestSuites((prev: TestSuite[]) => prev.map((suite: TestSuite) => 
                  suite.id === run_id 
                    ? {
                        ...suite,
                        tests: suite.tests.map((t: any) => 
                          t.id === test.id ? JSON.parse(test) : t
                        )
                      }
                    : suite
                ));
              } else {
                // Handle full suite updates
                setTestSuites((prev: TestSuite[]) => prev.map((suite: TestSuite) => 
                  suite.id === updatedSuite.id ? updatedSuite : suite
                ));
              }
              break;
              
            case 'test_suite_completed':
            case 'test_suite_failed':
              const completedSuite = typeof message.data === 'string' 
                ? JSON.parse(message.data) 
                : message.data;
              setTestSuites((prev: TestSuite[]) => prev.map((suite: TestSuite) => 
                suite.id === completedSuite.id ? completedSuite : suite
              ));
              break;
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        // Attempt to reconnect after 3 seconds
        setTimeout(() => {
          if (wsRef.current?.readyState === WebSocket.CLOSED) {
            connect();
          }
        }, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('Failed to connect to WebSocket:', error);
    }
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  const sendMessage = (message: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(message);
    }
  };

  useEffect(() => {
    connect();
    
    return () => {
      disconnect();
    };
  }, [url]);

  return {
    isConnected,
    testSuites,
    lastMessage,
    sendMessage,
    connect,
    disconnect
  };
};