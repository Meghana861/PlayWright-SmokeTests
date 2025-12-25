# Test Dashboard POC - Full Stack Playwright Testing Solution

A complete full-stack application for monitoring Playwright test execution with real-time updates, custom dashboard, and screenshot viewing capabilities.

## 🏗️ Architecture Overview

```
PlayWright POC/
├── backend/                 # FastAPI Backend
│   ├── venv/               # Python Virtual Environment
│   ├── main.py             # FastAPI Application
│   ├── requirements.txt    # Python Dependencies
│   ├── tests/              # Playwright Test Suite
│   │   └── smoke/
│   │       ├── conftest.py
│   │       └── test_build_integrity.py
│   ├── playwright.config.js
│   ├── pytest.ini
│   ├── logs/               # Test Execution Logs
│   └── test-results/       # Screenshots & Videos
│
├── frontend/               # React TypeScript Frontend
│   ├── public/
│   ├── src/
│   │   ├── components/     # React Components
│   │   │   ├── Dashboard.tsx
│   │   │   ├── TestSuitePanel.tsx
│   │   │   └── TestCard.tsx
│   │   ├── hooks/          # Custom React Hooks
│   │   │   └── useWebSocket.ts
│   │   ├── types/          # TypeScript Interfaces
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   └── index.tsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── tsconfig.json
│
└── README.md               # This file
```

## 🎯 Key Features

### **Backend (FastAPI + Playwright)**
- ✅ **RESTful API** for test management
- ✅ **WebSocket support** for real-time updates
- ✅ **Automated test execution** with progress tracking
- ✅ **Screenshot and video capture** on test failures
- ✅ **Comprehensive logging** with structured output
- ✅ **File serving** for screenshots and logs
- ✅ **Virtual environment isolation**

### **Frontend (React + TypeScript + Tailwind)**
- ✅ **Real-time dashboard** with live test progress
- ✅ **WebSocket integration** for instant updates
- ✅ **Interactive test cards** with status indicators
- ✅ **Screenshot modal viewer** for failed tests
- ✅ **Progress bars and statistics**
- ✅ **Responsive design** with Tailwind CSS
- ✅ **Live logging console**

### **Testing Suite (Playwright + pytest)**
- ✅ **6 comprehensive smoke tests**
- ✅ **Asynchronous execution**
- ✅ **Detailed logging** for each test step
- ✅ **Screenshot capture** on failures
- ✅ **Configurable test markers**

## 🏗️ Tech Stack

**Backend:**
- Python 3.x
- FastAPI
- Pydantic
- Supabase client

**Frontend:**
- React.js (SPA)
- Tailwind CSS

**Testing:**
- pytest
- pytest-playwright
- pytest-asyncio
- Playwright

## 📁 Project Structure

```
PlayWright POC/
├── tests/
│   └── smoke/
│       ├── conftest.py              # Pytest fixtures and configuration
│       └── test_build_integrity.py  # 6 smoke tests
├── logs/                            # Test execution logs (auto-generated)
├── playwright-report/               # HTML reports (auto-generated)
├── test-results/                    # Trace files (auto-generated)
├── playwright.config.js             # Playwright configuration with Trace Viewer
├── pytest.ini                       # Pytest configuration
├── requirements.txt                 # Python dependencies
└── README.md                        # This file
```

## 🚀 Setup Instructions

### Prerequisites

- Python 3.8 or higher
- Node.js (for Playwright)
- pip (Python package manager)

### Installation

1. **Clone or navigate to the project directory:**
   ```powershell
   cd "c:\Users\Meghana Nemani\Documents\PlayWright POC"
   ```

2. **Create and activate a virtual environment (recommended):**
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```

3. **Install Python dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```

4. **Install Playwright browsers:**
   ```powershell
   playwright install chromium
   # Optional: Install other browsers
   # playwright install firefox
   # playwright install webkit
   ```

5. **Create logs directory:**
   ```powershell
   New-Item -ItemType Directory -Force -Path logs
   ```

## ⚙️ Configuration

### Update Application URL

Before running tests, update the `BASE_URL` in `tests/smoke/test_build_integrity.py`:

```python
BASE_URL = "http://localhost:3000"  # Change to your application URL
```

### Update Test Credentials

For the authentication happy path test, update the credentials:

```python
test_email = "test@example.com"      # Your test user email
test_password = "TestPassword123!"   # Your test user password
```

### Adjust SSO Provider URL

For the SSO redirect test, update the expected URL pattern:

```python
await page.wait_for_url("**/auth/**", timeout=10000)  # Adjust to match your SSO provider
```

## 🧪 Running the Tests

### Run All Smoke Tests

```powershell
pytest tests/smoke/test_build_integrity.py -m smoke
```

### Run Specific Test

```powershell
pytest tests/smoke/test_build_integrity.py::test_url_accessibility_and_structure
```

### Run with Visible Browser (Headed Mode)

```powershell
pytest tests/smoke/test_build_integrity.py -m smoke --headed
```

### Run with Slow Motion (for demonstration)

```powershell
pytest tests/smoke/test_build_integrity.py -m smoke --headed --slowmo 500
```

### Run with Trace Recording Enabled

```powershell
pytest tests/smoke/test_build_integrity.py -m smoke --tracing on
```

### Run with Video Recording

```powershell
pytest tests/smoke/test_build_integrity.py -m smoke --video on
```

### Run in Parallel (faster execution)

```powershell
pytest tests/smoke/test_build_integrity.py -m smoke -n auto
```

## 📊 Test Suite Components

### 6 Smoke Tests Included

1. **`test_url_accessibility_and_structure`**
   - Validates home page loads successfully (HTTP 200)
   - Checks navigation bar and footer are present

2. **`test_content_and_login_elements`**
   - Verifies login page has email, password fields, and login button

3. **`test_login_error_handling`**
   - Tests validation errors when submitting empty login form

4. **`test_authentication_happy_path`**
   - Tests successful login flow with valid credentials
   - Validates redirect to dashboard and welcome message

5. **`test_sso_button_visibility`**
   - Verifies SSO login button is visible on login page

6. **`test_sso_redirect_flow`**
   - Tests SSO button click redirects to external provider

## 🔍 Debugging with Trace Viewer

The POC is configured to record traces on test retry (`trace: 'on-first-retry'`).

### View Traces After Test Failure

1. **Locate the trace file** in `test-results/` directory
2. **Open trace viewer:**
   ```powershell
   playwright show-trace test-results/<test-name>/<trace-file>.zip
   ```

### Trace Viewer Features

- **Timeline:** Visual timeline of all test actions
- **Video:** Step-by-step video playback
- **Screenshots:** DOM snapshots at each step
- **Network:** Network requests and responses
- **Console:** Browser console logs
- **Actions:** Click, type, navigate actions with timing

### Alternative Trace Configurations

Edit `playwright.config.js` to change trace behavior:

```javascript
trace: 'on'                    // Always record traces
trace: 'on-first-retry'       // Record only on retry (default)
trace: 'retain-on-failure'    // Keep traces only for failed tests
trace: 'off'                  // Disable trace recording
```

## 📝 Logging

### Backend Logging

The test suite uses Python's `logging` module for comprehensive logging:

- **Info Level:** Test progress, actions, assertions
- **Format:** Timestamp, level, module, message
- **Output:** Console (terminal) and file (`logs/test_execution.log`)

### Example Log Output

```
2025-11-07 10:30:15 - INFO - [test_build_integrity] - Test 'test_url_accessibility_and_structure': Starting URL accessibility and structure validation
2025-11-07 10:30:15 - INFO - [test_build_integrity] - Test 'test_url_accessibility_and_structure': Navigating to home page at http://localhost:3000
2025-11-07 10:30:16 - INFO - [test_build_integrity] - Test 'test_url_accessibility_and_structure': ✓ HTTP response status is 200
2025-11-07 10:30:16 - INFO - [test_build_integrity] - Test 'test_url_accessibility_and_structure': ✓ Navigation bar is visible
2025-11-07 10:30:16 - INFO - [test_build_integrity] - Test 'test_url_accessibility_and_structure': ✓ Footer is visible
```

## 🔧 Integration with Backend Services

### FastAPI Integration Example

```python
# In your FastAPI test setup
from fastapi.testclient import TestClient
from your_app.main import app

@pytest.fixture(scope="session")
def api_client():
    """Fixture to provide FastAPI test client."""
    return TestClient(app)

# Use in tests
async def test_api_and_ui_integration(page: Page, api_client):
    # Create test data via API
    response = api_client.post("/api/users", json={...})
    
    # Verify in UI
    await page.goto("http://localhost:3000/users")
    # ... assertions
```

### Supabase Integration Example

```python
# In conftest.py
from supabase import create_client, Client

@pytest.fixture(scope="session")
def supabase_client() -> Client:
    """Fixture to provide Supabase client."""
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_KEY")
    return create_client(url, key)

# Use in tests
async def test_database_and_ui_sync(page: Page, supabase_client):
    # Insert test data
    supabase_client.table('users').insert({...}).execute()
    
    # Verify in UI
    await page.goto("http://localhost:3000/users")
    # ... assertions
```

## 📈 Reports

### HTML Report

Pytest generates an HTML report automatically:

```powershell
pytest tests/smoke/test_build_integrity.py -m smoke --html=report.html --self-contained-html
```

View: Open `report.html` in your browser

### JSON Report

For CI/CD integration:

```powershell
pytest tests/smoke/test_build_integrity.py -m smoke --json-report --json-report-file=report.json
```

## 🎯 Best Practices Demonstrated

1. **Asynchronous Testing:** All tests use `async/await` for better performance
2. **Explicit Logging:** Every action is logged with context
3. **Fixture-Based Architecture:** Reusable test components
4. **Test Markers:** Categorize tests for selective execution
5. **Robust Selectors:** Multiple selector strategies for resilience
6. **Timeout Configuration:** Appropriate timeouts for stability
7. **Clear Assertions:** Descriptive error messages
8. **Documentation:** Comprehensive docstrings and comments

## 🔐 Environment Variables (Optional)

Create a `.env` file for sensitive configuration:

```env
BASE_URL=http://localhost:3000
TEST_EMAIL=test@example.com
TEST_PASSWORD=TestPassword123!
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
```

Load in tests:

```python
from dotenv import load_dotenv
import os

load_dotenv()
BASE_URL = os.getenv("BASE_URL", "http://localhost:3000")
```

## 🚨 Troubleshooting

### Tests Fail with "Browser not found"

```powershell
playwright install chromium
```

### Tests Timeout

- Increase timeout in `playwright.config.js`
- Check if application is running
- Verify BASE_URL is correct

### Selectors Don't Match

- Update selectors in `test_build_integrity.py` to match your UI
- Use Playwright Inspector: `playwright codegen http://localhost:3000`

### Trace Viewer Not Working

```powershell
# Reinstall Playwright
pip install --force-reinstall playwright
playwright install
```

## 📚 Additional Resources

- [Playwright Documentation](https://playwright.dev/python/)
- [pytest Documentation](https://docs.pytest.org/)
- [pytest-playwright Plugin](https://github.com/microsoft/playwright-pytest)
- [Playwright Trace Viewer](https://playwright.dev/python/docs/trace-viewer)

## 🤝 Contributing

This is a POC. For production use:
- Add more comprehensive test coverage
- Implement Page Object Model (POM) pattern
- Add API-level smoke tests
- Configure CI/CD pipeline integration
- Add performance benchmarking

## 📄 License

This POC is provided as-is for demonstration purposes.

---

**Created by:** Senior QA Automation Engineer  
**Date:** November 7, 2025  
**Purpose:** Build Integrity Smoke Test Suite POC
