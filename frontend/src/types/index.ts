// TypeScript interfaces for the test dashboard

export interface TestRun {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'passed' | 'failed' | 'skipped';
  start_time?: string;
  end_time?: string;
  duration?: number;
  error_message?: string;
  screenshot_path?: string;
  video_path?: string;
}

export interface TestSuite {
  id: string;
  name: string;
  status: 'running' | 'completed' | 'failed';
  start_time: string;
  end_time?: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  tests: TestRun[];
}

export interface WebSocketMessage {
  type: 'test_run_started' | 'test_started' | 'test_completed' | 'test_progress' | 'test_suite_completed' | 'test_suite_failed';
  data: any;
}

export interface LogFile {
  filename: string;
  content?: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}