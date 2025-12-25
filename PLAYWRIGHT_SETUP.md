# Playwright Test Automation Setup Guide

## Overview
This project implements a comprehensive browser automation test suite using Python Playwright with a real-time web dashboard for test execution and monitoring.

## Architecture

### Core Components

#### 1. Backend (`/backend/`)
- **FastAPI Server** (`main.py`): REST API with WebSocket support for real-time updates
- **Playwright Tests** (`tests/smoke/test_build_integrity_simple.py`): Comprehensive browser automation tests
- **Test Configuration** (`pytest.ini`): pytest configuration for HTML/JSON reporting
- **Dependencies** (`requirements.txt`): Python package requirements

#### 2. Frontend (`/frontend/`)
- **React Dashboard** (`src/`): Real-time test execution dashboard with WebSocket integration
- **Test Configuration UI**: Form-based credential input and test configuration
- **Live Results Display**: Real-time progress updates and screenshot galleries

## Test Suite Features

### 🧪 Test Cases
1. **URL Accessibility and Structure** - Verifies website accessibility and basic HTML structure
2. **Content and Login Elements** - Checks for presence of login buttons and authentication elements
3. **Login Error Handling** - Tests 404 error handling and proper HTTP status codes
4. **Authentication Happy Path** - Tests manual login functionality when forms are available
5. **SSO Login Functionality** - Comprehensive Google OAuth SSO testing with credential automation
6. **Manual Login Fallback** - Fallback testing for sites without SSO

### 🔐 SSO Authentication Features
- **Google OAuth Integration**: Automated Google sign-in flow with proper 2-step authentication
- **Smart Selectors**: Google-optimized CSS selectors (`#identifierId`, `#identifierNext`, `#passwordNext`)
- **Credential Verification**: Validates credential entry and field completion
- **Fallback Strategy**: Graceful degradation when SSO is unavailable
- **Error Handling**: Comprehensive error handling without test suite failures

### 📸 Screenshot Automation
- **Step-by-Step Capture**: Automatic screenshot capture at each test step
- **Timestamped Files**: Screenshots with unique timestamps for easy identification
- **Error Documentation**: Screenshots captured on failures for debugging
- **Gallery View**: Frontend displays all screenshots in organized gallery format

## File Structure and Connections

```
PlayWright POC/
├── backend/
│   ├── main.py                           # FastAPI server with WebSocket support
│   ├── pytest.ini                       # Pytest configuration for reporting
│   ├── requirements.txt                  # Python dependencies
│   ├── tests/smoke/
│   │   ├── conftest.py                  # Pytest fixtures and configuration
│   │   └── test_build_integrity_simple.py  # Main test suite
│   ├── test-results/                    # Generated test reports and screenshots
│   └── logs/                           # Application logs
├── frontend/
│   ├── src/
│   │   ├── App.tsx                      # Main React application
│   │   ├── components/
│   │   │   ├── Dashboard.tsx            # Main dashboard component
│   │   │   ├── TestConfigForm.tsx       # Test configuration form
│   │   │   ├── TestCard.tsx            # Individual test result display
│   │   │   └── TestSuitePanel.tsx      # Test suite progress panel
│   │   ├── hooks/
│   │   │   └── useWebSocket.ts         # WebSocket hook for real-time updates
│   │   └── types/
│   │       └── index.ts                # TypeScript type definitions
│   └── package.json                    # Frontend dependencies
└── test-dashboard/                     # Legacy dashboard (can be removed)
```

## Connection Flow

### 1. Test Execution Flow
```
Frontend Form → FastAPI Endpoint → Pytest Runner → Playwright Tests → WebSocket Updates → Frontend Dashboard
```

### 2. Credential Flow
```
Frontend Form → Backend Environment Variables → Test Functions → SSO Authentication → Website Login
```

### 3. Screenshot Flow
```
Playwright Tests → Screenshot Capture → File Storage → Static File Serving → Frontend Gallery
```

## Required Files for Playwright

### Essential Backend Files
- `main.py` - FastAPI server and test orchestration
- `tests/smoke/test_build_integrity_simple.py` - Main test suite
- `tests/smoke/conftest.py` - Pytest fixtures
- `pytest.ini` - Test configuration
- `requirements.txt` - Python dependencies

### Essential Frontend Files
- `src/App.tsx` - Main application
- `src/components/Dashboard.tsx` - Dashboard UI
- `src/components/TestConfigForm.tsx` - Configuration form
- `src/hooks/useWebSocket.ts` - Real-time updates
- `package.json` - Dependencies

### Configuration Files
- `.env` (optional) - Environment variables for default credentials
- `tsconfig.json` - TypeScript configuration
- `tailwind.config.js` - Styling configuration

## Removed Unnecessary Files
- `playwright.config.js` - Not needed for Python Playwright
- `test_sso_simple.py` - Redundant, functionality moved to main test file
- `test-dashboard/` - Legacy dashboard, replaced by `/frontend/`

## Environment Variables

### Required for Testing
```bash
WEBSITE_URL=https://your-website.com/
TEST_USERNAME=your-email@domain.com
TEST_PASSWORD=your-password
SSO_USERNAME=your-email@domain.com  # Can be same as TEST_USERNAME
SSO_PASSWORD=your-password          # Can be same as TEST_PASSWORD
```

### Optional
```bash
BROWSER_TYPE=chromium              # chromium, firefox, webkit
HEADLESS=true                      # true/false
TIMEOUT=30000                      # milliseconds
```

## Running the System

### 1. Start Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8080
```

### 2. Start Frontend
```bash
cd frontend
npm install
npm start
```

### 3. Access Dashboard
Open `http://localhost:3000` in your browser

## Key Features Implemented

### ✅ Completed Features
- ✅ Full Playwright browser automation
- ✅ Real-time WebSocket test updates
- ✅ Comprehensive SSO authentication
- ✅ Screenshot capture and gallery
- ✅ Error handling and fallback strategies
- ✅ Credential management system
- ✅ HTML/JSON test reporting
- ✅ Windows compatibility

### 🧪 Test Results Dashboard
The frontend dashboard provides:
- **Live Progress**: Real-time test execution progress
- **Individual Test Cards**: Status, timing, and screenshots for each test
- **Error Messages**: Detailed error information when tests fail
- **Screenshot Gallery**: Visual documentation of test execution
- **Configuration Form**: Easy credential and URL configuration

## Troubleshooting

### Common Issues
1. **WebSocket Connection Errors**: Ensure backend is running on port 8080
2. **SSO Login Failures**: Verify credentials are set in environment or form
3. **Screenshot Missing**: Check test-results directory permissions
4. **Tests Hanging**: Increase timeout values for slow websites

### Debug Features
- **Enhanced Logging**: Comprehensive logging in backend console
- **Screenshot Documentation**: Visual debugging through automated screenshots
- **Error Isolation**: Tests continue even if individual components fail
- **Credential Debugging**: Secure credential validation without exposing sensitive data

This setup provides a robust, scalable solution for automated website testing with comprehensive SSO support and real-time monitoring capabilities.